package uz.kuch.app;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.view.WindowManager;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.lang.ref.WeakReference;

/**
 * Kuch native Android imkoniyatlari:
 * 1) setKeepAwake — mashg'ulot davomida ekranni uyg'oq saqlash (FLAG_KEEP_SCREEN_ON)
 * 2) duckAudio — Spotify/musiqani to'xtatmasdan signal vaqtida qisqa pasaytirish (AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
 * 3) startRestTimer / stopRestTimer — ekran yopiqda ham jonli dam olish taymeri (Foreground Service)
 */
@CapacitorPlugin(name = "KuchNative")
public class KuchNativePlugin extends Plugin {

    private static WeakReference<KuchNativePlugin> activeRef = new WeakReference<>(null);
    private static volatile boolean inForeground = true;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private AudioFocusRequest currentFocusRequest;
    private Runnable abandonFocusTask;
    private final AudioManager.OnAudioFocusChangeListener focusListener = focusChange -> {
        // Qisqa signal uchun — maxsus reaksiya talab qilinmaydi
    };

    @Override
    public void load() {
        activeRef = new WeakReference<>(this);
    }

    @Override
    protected void handleOnResume() {
        inForeground = true;
    }

    @Override
    protected void handleOnPause() {
        inForeground = false;
    }

    @Override
    protected void handleOnDestroy() {
        releaseAudioFocus();
        super.handleOnDestroy();
    }

    public static boolean isAppInForeground() {
        return inForeground;
    }

    public static void dispatchRestAction(String action) {
        KuchNativePlugin plugin = activeRef.get();
        if (plugin == null) return;
        JSObject data = new JSObject();
        data.put("action", action);
        plugin.notifyListeners("restAction", data);
    }

    @PluginMethod
    public void setKeepAwake(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }
        activity.runOnUiThread(() -> {
            if (enabled) {
                activity.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            } else {
                activity.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void duckAudio(PluginCall call) {
        int rawDuration = call.getInt("durationMs", 600);
        int durationMs = Math.max(150, Math.min(4000, rawDuration));
        Context ctx = getContext();
        AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
        if (am == null) {
            call.resolve();
            return;
        }

        if (abandonFocusTask != null) {
            handler.removeCallbacks(abandonFocusTask);
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (currentFocusRequest == null) {
                AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build();
                currentFocusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                    .setAudioAttributes(attrs)
                    .setOnAudioFocusChangeListener(focusListener)
                    .build();
            }
            am.requestAudioFocus(currentFocusRequest);
        } else {
            //noinspection deprecation
            am.requestAudioFocus(
                focusListener,
                AudioManager.STREAM_NOTIFICATION,
                AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK
            );
        }

        abandonFocusTask = this::releaseAudioFocus;
        handler.postDelayed(abandonFocusTask, durationMs);
        call.resolve();
    }

    private void releaseAudioFocus() {
        if (abandonFocusTask != null) {
            handler.removeCallbacks(abandonFocusTask);
            abandonFocusTask = null;
        }
        Context ctx = getContext();
        if (ctx == null) return;
        AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
        if (am == null) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (currentFocusRequest != null) {
                am.abandonAudioFocusRequest(currentFocusRequest);
            }
        } else {
            //noinspection deprecation
            am.abandonAudioFocus(focusListener);
        }
    }

    @PluginMethod
    public void startRestTimer(PluginCall call) {
        Long endAtMs = call.getLong("endAtMs");
        if (endAtMs == null || endAtMs <= System.currentTimeMillis()) {
            call.resolve();
            return;
        }
        Context ctx = getContext();
        // Android 13+: ruxsat bo'lmasa foreground bildirishnoma ishga tushmaydi — ilovani to'xtatmasdan jim o'tamiz.
        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            call.resolve();
            return;
        }

        Intent intent = new Intent(ctx, RestTimerService.class);
        intent.setAction(RestTimerService.ACTION_START);
        intent.putExtra(RestTimerService.EXTRA_END_AT, endAtMs);
        intent.putExtra(RestTimerService.EXTRA_TITLE, call.getString("title", "Dam olish"));
        intent.putExtra(RestTimerService.EXTRA_NEXT, call.getString("nextLabel", "Keyingi mashqqa tayyorlaning"));

        try {
            ContextCompat.startForegroundService(ctx, intent);
        } catch (Exception ignored) {
            // Android 12+ fonda startForegroundService cheklovi bo'lsa ilova yiqilmasin
        }
        call.resolve();
    }

    @PluginMethod
    public void stopRestTimer(PluginCall call) {
        Context ctx = getContext();
        Intent intent = new Intent(ctx, RestTimerService.class);
        intent.setAction(RestTimerService.ACTION_STOP);
        try {
            ctx.stopService(intent);
        } catch (Exception ignored) {
            // jim
        }
        call.resolve();
    }
}
