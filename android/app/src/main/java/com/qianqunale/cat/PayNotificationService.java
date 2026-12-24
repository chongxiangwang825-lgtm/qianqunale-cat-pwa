package com.qianqunale.cat;

import android.app.Notification;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Local-only NotificationListenerService that captures payment/receipt alerts
 * from WeChat, Alipay, UnionPay, SMS, and major Chinese banking apps and queues
 * them in SharedPreferences for SmartTextParser + cross-channel dedup inside the app.
 */
public class PayNotificationService extends NotificationListenerService {
    public static final String PREFS_NAME = "qianqunale_notif_queue";
    public static final String KEY_QUEUE = "pending_items";
    public static final String KEY_AUTO_SAVE = "auto_save_enabled";
    private static final int MAX_QUEUE_SIZE = 50;
    private static final long EXACT_DEDUP_WINDOW_MS = 5_000L;
    private static final int MAX_RECENT_KEYS = 20;

    private static final String PKG_WECHAT = "com.tencent.mm";
    private static final String PKG_ALIPAY = "com.eg.android.AlipayGphone";
    private static final String PKG_UNIONPAY = "com.unionpay";

    private static final Set<String> SMS_AND_BANK_PKGS = new HashSet<>(Arrays.asList(
            "com.android.mms",
            "com.google.android.apps.messaging",
            "com.samsung.android.messaging",
            "com.hihonor.mms",
            "com.huawei.mms",
            "com.miui.mms",
            "com.xiaomi.mms",
            "com.coloros.mms",
            "com.vivo.mms",
            "com.mipay.wallet",
            "cmb.pb",
            "com.cmbchina.ccd.pluto.cmbActivity",
            "com.icbc",
            "com.icbc.elife",
            "com.icbc.im",
            "com.chinamworld.main",
            "com.android.bankabc",
            "com.chinamworld.bocmbci",
            "com.bankcomm.Bankcomm",
            "com.bankcomm.maidanba",
            "com.pingan.paces.ccms",
            "com.pingan.pocketbank",
            "com.ecitic.bank.mobile",
            "com.spdbccc.app",
            "com.spdb.mobilebank.per",
            "com.cib.cibmb",
            "com.cebbank.mobile.cemb",
            "cn.com.cmbc.newmbank",
            "com.yitong.mbank.psbc",
            "com.cgbchina.xpt"
    ));

    private static final Pattern AMOUNT_RE = Pattern.compile("(?:[¥￥]\\s*[+-]?\\s*\\d+(?:,\\d{3})*(?:\\.\\d{1,2})?|[+-]?\\s*\\d+(?:,\\d{3})*(?:\\.\\d{1,2})?\\s*元|人民币\\s*[+-]?\\s*\\d+|金额\\s*[:：]?\\s*[+-]?\\s*\\d+)");
    private static final Pattern TX_ACTION_RE = Pattern.compile("(?i)(?:支付|付款|消费|支出|支取|扣款|扣费|刷卡|转出|汇出|转账|收款(?!码|方|人(?!民币))|收入|入账|到账|存入|汇入|转入|退款|退回|工资|薪资|发薪|代发|报销|结息|分红|交易(?:提醒|成功|完成|金额)|动账(?:提醒|通知)|(?:金额|人民币|RMB|CNY|[¥￥])\\s*[+-]\\s*\\d)");
    private static final Pattern WECHAT_PAY_RE = Pattern.compile("(微信支付|微信收款|支付成功|付款成功|已支付|收款(?!码|方|人(?!民币))|收款到账|已存入零钱|扣费成功|扣款成功|向.+付款|转账|退款|退回)");
    private static final Pattern ALIPAY_PAY_RE = Pattern.compile("(支付成功|付款成功|成功付款|你已付款|已支付|向.+付款|付款[¥￥]?\\d|收款(?!码|方|人(?!民币))|消费|支出|扣款|扣费|转账|转出|转入|退款|退回|到账|动账提醒|交易提醒)");
    private static final Pattern BANK_PAY_RE = Pattern.compile("(?i)(消费|支出|支取|扣款|扣费|快捷支付|网上支付|条码支付|扫码支付|刷卡|支付|付款|转账|转出|转入|汇出|汇入|收款(?!码|方|人(?!民币))|收入|入账|到账|存入|退款|退回|工资|薪资|发薪|代发|报销|结息|分红|交易(?:提醒|成功|完成|金额)|动账(?:提醒|通知)|(?:金额|人民币|RMB|CNY|[¥￥])\\s*[+-]\\s*\\d)");
    private static final Pattern PROMO_NOISE_RE = Pattern.compile("(验证码|动态密码|校验码|奖品|中奖|体验金|理财体验|理财产品|现金类理财|立减金|代金券|优惠券|满减券|消费券|免息券|加息券|抵扣券|话费券|刷卡金|返现券|卡券|红包雨|最高领|免费领|红包待使用|点击领取|立即领取|去领取|抽奖|理财推荐|七日年化|预期收益|可借额度|最高可借|授信额度|额度提升|借款|贷款|账单分期|最低还款|广告|立即查看优惠|待领取|账单已出|还款提醒|最后还款日|账单金额|本月账单|待还金额|应还金额|信用卡账单|积分即将过期|余额不足|支付失败|扣款失败|交易失败|转账失败|付款失败|权益已到账)");

    private final LinkedHashMap<String, Long> recentExactKeys = new LinkedHashMap<>();

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null) return;
        if (sbn.isOngoing()) return;
        Notification n = sbn.getNotification();
        if (n == null) return;
        if ((n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;

        String pkg = sbn.getPackageName();
        if (pkg == null) return;
        boolean isWechat = PKG_WECHAT.equals(pkg);
        boolean isAlipay = PKG_ALIPAY.equals(pkg);
        boolean isUnionPay = PKG_UNIONPAY.equals(pkg);
        boolean isSmsOrBank = SMS_AND_BANK_PKGS.contains(pkg) || pkg.contains("bank") || pkg.contains("mms");

        if (!isWechat && !isAlipay && !isUnionPay && !isSmsOrBank) return;

        Bundle extras = n.extras;
        if (extras == null) return;
        CharSequence titleCs = extras.getCharSequence(Notification.EXTRA_TITLE);
        CharSequence textCs = extras.getCharSequence(Notification.EXTRA_TEXT);
        CharSequence bigCs = extras.getCharSequence(Notification.EXTRA_BIG_TEXT);

        String title = titleCs != null ? titleCs.toString().trim() : "";
        String text = bigCs != null && bigCs.length() > (textCs != null ? textCs.length() : 0)
                ? bigCs.toString().trim()
                : (textCs != null ? textCs.toString().trim() : "");
        if (title.isEmpty() && text.isEmpty()) return;

        String combined = title + "\n" + text;
        if (!AMOUNT_RE.matcher(combined).find()) return;
        if (PROMO_NOISE_RE.matcher(combined).find()) return;
        if (!TX_ACTION_RE.matcher(combined).find()) return;

        String accountHint = "微信支付";
        String channel = "bank";
        if (isWechat) {
            if (!WECHAT_PAY_RE.matcher(combined).find()) return;
            accountHint = "微信支付";
            channel = "wallet";
        } else if (isAlipay) {
            if (!ALIPAY_PAY_RE.matcher(combined).find()) return;
            accountHint = "支付宝";
            channel = "wallet";
        } else if (isUnionPay) {
            if (!BANK_PAY_RE.matcher(combined).find() && !ALIPAY_PAY_RE.matcher(combined).find()) return;
            accountHint = combined.contains("信用卡") ? "信用卡" : "储蓄卡";
            channel = "bank";
        } else {
            if (!BANK_PAY_RE.matcher(combined).find()) return;
            accountHint = combined.contains("信用卡") ? "信用卡" : "储蓄卡";
            channel = "bank";
        }

        long now = System.currentTimeMillis();
        String dedupKey = pkg + "|" + title + "|" + text;
        if (isRecentExactDuplicate(dedupKey, now)) {
            return;
        }

        enqueueNotification(pkg, channel, title, text, accountHint, now);
    }

    private synchronized boolean isRecentExactDuplicate(String key, long now) {
        Iterator<Map.Entry<String, Long>> it = recentExactKeys.entrySet().iterator();
        while (it.hasNext()) {
            Map.Entry<String, Long> e = it.next();
            if ((now - e.getValue()) > EXACT_DEDUP_WINDOW_MS) {
                it.remove();
            }
        }
        Long prev = recentExactKeys.get(key);
        if (prev != null && (now - prev) <= EXACT_DEDUP_WINDOW_MS) {
            return true;
        }
        recentExactKeys.put(key, now);
        while (recentExactKeys.size() > MAX_RECENT_KEYS) {
            Iterator<String> kIt = recentExactKeys.keySet().iterator();
            if (kIt.hasNext()) {
                kIt.next();
                kIt.remove();
            }
        }
        return false;
    }

    private synchronized void enqueueNotification(String pkg, String channel, String title, String text, String accountHint, long ts) {
        try {
            SharedPreferences sp = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
            String raw = sp.getString(KEY_QUEUE, "[]");
            JSONArray arr = new JSONArray(raw);

            JSONObject obj = new JSONObject();
            obj.put("pkg", pkg);
            obj.put("channel", channel);
            obj.put("title", title);
            obj.put("text", text);
            obj.put("accountHint", accountHint);
            obj.put("timestamp", ts);
            arr.put(obj);

            if (arr.length() > MAX_QUEUE_SIZE) {
                JSONArray trimmed = new JSONArray();
                for (int i = arr.length() - MAX_QUEUE_SIZE; i < arr.length(); i++) {
                    trimmed.put(arr.get(i));
                }
                arr = trimmed;
            }
            sp.edit().putString(KEY_QUEUE, arr.toString()).apply();
        } catch (Exception ignored) {
        }
    }
}
