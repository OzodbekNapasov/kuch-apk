package uz.kuch.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

/**
 * Ekran yopiq yoki ilova fonda bo'lganda ham dam olish taymerini jonli ko'rsatuvchi
 * Android Foreground Service (shortService turi — Android 14/15/16 talablariga to'liq mos).
 */
public class RestTimerService extends Service {

    public static final String ACTION_START = "uz.kuch.app.REST_START";
    public static final String ACTION_STOP = "uz.kuch.app.REST_STOP";
    public static final String ACTION_PLUS_15 = "uz.kuch.app.REST_PLUS_15";
    public static final String ACTION_SKIP = "uz.kuch.app.REST_SKIP";

    public static final String EXTRA_END_AT = "endAtMs";
    public static final String EXTRA_TITLE = "title";
    public static final String EXTRA_NEXT = "nextLabel";

    private static final String CHANNEL_TICK = "kuch_rest_timer";
    private static final String CHANNEL_DONE = "kuch_rest_done";
    private static final int NOTIF_ID_ONGOING = 4201;
    private static final int NOTIF_ID_DONE = 4202;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private Runnable finishTask;

    private long endAtMs = 0L;
    private String currentTitle = "Dam olish";
    private String currentNext = "Keyingi mashqqa tayyorlaning";

    @Override
    public void onCreate() {
        super.onCreate();
        ensureChannels();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) {
            stopSelf();
            return START_NOT_STICKY;
        }
        String action = intent.getAction();
        if (ACTION_STOP.equals(action)) {
            cancelTimers();
            stopForegroundCompat();
            stopSelf();
            return START_NOT_STICKY;
        }
        if (ACTION_SKIP.equals(action)) {
            KuchNativePlugin.dispatchRestAction("skip");
            cancelTimers();
            stopForegroundCompat();
            stopSelf();
            return START_NOT_STICKY;
        }
        if (ACTION_PLUS_15.equals(action)) {
            endAtMs = Math.max(System.currentTimeMillis(), endAtMs) + 15_000L;
            KuchNativePlugin.dispatchRestAction("plus15");
            showAndSchedule();
            return START_NOT_STICKY;
        }

        endAtMs = intent.getLongExtra(EXTRA_END_AT, 0L);
        String t = intent.getStringExtra(EXTRA_TITLE);
        String n = intent.getStringExtra(EXTRA_NEXT);
        if (t != null && !t.isEmpty()) currentTitle = t;
        if (n != null && !n.isEmpty()) currentNext = n;

        long remainingMs = endAtMs - System.currentTimeMillis();
        if (remainingMs <= 500L) {
            stopSelf();
            return START_NOT_STICKY;
        }

        showAndSchedule();
        return START_NOT_STICKY;
    }

    private void showAndSchedule() {
        Notification notif = buildOngoingNotification();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(NOTIF_ID_ONGOING, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_SHORT_SERVICE);
        } else {
            startForeground(NOTIF_ID_ONGOING, notif);
        }

        cancelTimers();
        long delayMs = Math.max(0L, endAtMs - System.currentTimeMillis());
        finishTask = () -> {
            postRestCompleteAlert();
            stopForegroundCompat();
            stopSelf();
        };
        handler.postDelayed(finishTask, delayMs);
    }

    private Notification buildOngoingNotification() {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentPi = PendingIntent.getActivity(
            this,
            0,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Intent plusIntent = new Intent(this, RestTimerService.class);
        plusIntent.setAction(ACTION_PLUS_15);
        PendingIntent plusPi = PendingIntent.getService(
            this,
            1,
            plusIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Intent skipIntent = new Intent(this, RestTimerService.class);
        skipIntent.setAction(ACTION_SKIP);
        PendingIntent skipPi = PendingIntent.getService(
            this,
            2,
            skipIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CHANNEL_TICK)
            .setSmallIcon(R.drawable.ic_stat_kuch)
            .setColor(0xFF30D158)
            .setContentTitle(currentTitle)
            .setContentText(currentNext)
            .setContentIntent(contentPi)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setCategory(NotificationCompat.CATEGORY_PROGRESS)
            .setWhen(endAtMs)
            .setShowWhen(true)
            .setUsesChronometer(true)
            .addAction(0, "+15 s", plusPi)
            .addAction(0, "O'tkazish", skipPi);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            b.setChronometerCountDown(true);
        }
        return b.build();
    }

    private void postRestCompleteAlert() {
        // Agar ilova oldinda bo'lsa WebView/JS o'zi signal chaladi; faqat fonda bo'lganda bildirishnoma chiqaramiz.
        if (KuchNativePlugin.isAppInForeground()) return;

        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm == null) return;

        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentPi = PendingIntent.getActivity(
            this,
            10,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Notification done = new NotificationCompat.Builder(this, CHANNEL_DONE)
            .setSmallIcon(R.drawable.ic_stat_kuch)
            .setColor(0xFF30D158)
            .setContentTitle("Dam tugadi — boshlang!")
            .setContentText(currentNext)
            .setContentIntent(contentPi)
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .build();

        nm.notify(NOTIF_ID_DONE, done);
    }

    private void ensureChannels() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm == null) return;

        NotificationChannel tick = new NotificationChannel(
            CHANNEL_TICK,
            "Jonli dam olish taymeri",
            NotificationManager.IMPORTANCE_LOW
        );
        tick.setDescription("Mashg'ulot paytidagi jonli dam olish taymeri");
        tick.setShowBadge(false);
        nm.createNotificationChannel(tick);

        NotificationChannel done = new NotificationChannel(
            CHANNEL_DONE,
            "Dam tugashi signali",
            NotificationManager.IMPORTANCE_HIGH
        );
        done.setDescription("Dam olish vaqti tugaganda ogohlantirish");
        done.enableVibration(true);
        nm.createNotificationChannel(done);
    }

    private void cancelTimers() {
        if (finishTask != null) {
            handler.removeCallbacks(finishTask);
            finishTask = null;
        }
    }

    private void stopForegroundCompat() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE);
        } else {
            stopForeground(true);
        }
    }

    @Override
    public void onTimeout(int startId) {
        cancelTimers();
        stopForegroundCompat();
        stopSelf();
    }

    @Override
    public void onDestroy() {
        cancelTimers();
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
