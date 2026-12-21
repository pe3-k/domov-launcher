package eu.twofuture.domov;

import android.accessibilityservice.AccessibilityService;
import android.content.Intent;
import android.os.SystemClock;
import android.view.accessibility.AccessibilityEvent;

/** Keď sa objaví domovská obrazovka Amazonu, otvorí namiesto nej náš launcher. */
public class HomeService extends AccessibilityService {
    static final String AMAZON = "com.amazon.tv.launcher";
    /** Dokedy je presmerovanie vypnuté (keď si používateľ sám otvorí obrazovku Amazonu). */
    static volatile long pausedUntil = 0;

    @Override public void onAccessibilityEvent(AccessibilityEvent e) {
        if (e.getPackageName() == null || !AMAZON.contentEquals(e.getPackageName())) return;
        if (SystemClock.elapsedRealtime() < pausedUntil) return;
        startActivity(new Intent(this, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_NO_ANIMATION));
    }
    @Override public void onInterrupt() { }
}
