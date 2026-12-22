package pk.zahi.rent;

import android.app.*;
import android.app.job.*;
import android.content.*;
import android.webkit.CookieManager;
import java.io.*;
import java.net.*;
import org.json.JSONObject;

/** Asks the server about every 15 minutes whether there is something new, so the phone rings even when the app is closed. */
public class Alerts extends JobService {
    static void schedule(Context c) {
        JobScheduler s = c.getSystemService(JobScheduler.class); if (s.getPendingJob(1) == null) s.schedule(new JobInfo.Builder(1, new ComponentName(c, Alerts.class)).setPeriodic(15 * 60000L).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).build());
        NotificationChannel n = new NotificationChannel("trips", "Trips | سفر", NotificationManager.IMPORTANCE_HIGH); c.getSystemService(NotificationManager.class).createNotificationChannel(n);
    }
    @Override public boolean onStartJob(JobParameters p) { new Thread(() -> { try { check(); } catch (Throwable ignored) { } jobFinished(p, false); }).start(); return true; }
    @Override public boolean onStopJob(JobParameters p) { return false; }
    void check() throws Exception {
        String site = getString(R.string.site), cookie = CookieManager.getInstance().getCookie(site); if (cookie == null || !cookie.contains("zrc=")) return;
        HttpURLConnection h = (HttpURLConnection) new URL(site + "/api/ping").openConnection(); h.setConnectTimeout(15000); h.setReadTimeout(15000); h.setInstanceFollowRedirects(false); h.setRequestProperty("Cookie", cookie); if (h.getResponseCode() != 200) return;
        StringBuilder b = new StringBuilder(); try (BufferedReader r = new BufferedReader(new InputStreamReader(h.getInputStream(), "UTF-8"))) { for (String l; (l = r.readLine()) != null; ) b.append(l); }
        JSONObject o = new JSONObject(b.toString()), last = o.optJSONObject("last"); if (last == null) return; SharedPreferences s = getSharedPreferences("a", 0); long id = last.getLong("id"); if (id <= s.getLong("id", 0)) return; s.edit().putLong("id", id).apply(); if (MainActivity.visible) return;
        String text = last.getString(s.getString("lang", "ur")); Intent i = new Intent(this, MainActivity.class).putExtra("link", last.optString("link", "/alerts")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getSystemService(NotificationManager.class).notify(1, new Notification.Builder(this, "trips").setSmallIcon(R.drawable.ic_note).setColor(0xFF0E3B43).setContentTitle("Zahi Rent Cars").setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text)).setAutoCancel(true).setContentIntent(PendingIntent.getActivity(this, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT)).build());
    }
}
