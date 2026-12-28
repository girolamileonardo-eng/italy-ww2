package it.girolami.regno;
import android.app.*;import android.content.*;import android.net.Uri;import android.os.*;import android.view.*;import android.webkit.*;import android.widget.*;
import java.io.*;import java.net.*;import java.util.*;import java.util.regex.*;

/** Il gioco è dentro l'app (assets/gioco). Se online c'è una versione più nuova si usa quella, altrimenti si gioca anche senza rete. */
public class MainActivity extends Activity {
  static final String BASE = "https://girolamileonardo-eng.github.io/italy-ww2/rossa-dei-borghi/";
  FrameLayout radice; WebView web; View attesa; volatile boolean locale = true; long indietro; int cadute; boolean attiva;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) try { WindowManager.LayoutParams p = getWindow().getAttributes(); p.getClass().getField("layoutInDisplayCutoutMode").setInt(p, 1); getWindow().setAttributes(p); } catch (Exception e) {}
    radice = new FrameLayout(this); radice.setBackgroundColor(0xff8f1420); setContentView(radice); intero();
    mostraAttesa(); avvia();
  }
  void mostraAttesa() {
    LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); l.setGravity(Gravity.CENTER); l.setBackgroundColor(0xff8f1420);
    TextView t = new TextView(this); t.setText("Il Regno dei 3 Comuni"); t.setTextColor(0xfffff6e6); t.setTextSize(30); t.setTypeface(null, android.graphics.Typeface.BOLD); t.setGravity(Gravity.CENTER); l.addView(t);
    ProgressBar g = new ProgressBar(this); g.setPadding(0, 40, 0, 0); l.addView(g);
    attesa = l; radice.addView(l, new FrameLayout.LayoutParams(-1, -1));
  }
  void avvia() {
    new Thread(new Runnable() { public void run() {
      int mia = 0, rete = 0;
      try { mia = numero(leggi(getAssets().open("gioco/versione.json"))); } catch (Exception e) {}
      try { HttpURLConnection c = (HttpURLConnection) new URL(BASE + "versione.json?t=" + System.currentTimeMillis()).openConnection(); c.setConnectTimeout(3000); c.setReadTimeout(3000); c.setUseCaches(false);
        if (c.getResponseCode() == 200) rete = numero(leggi(c.getInputStream())); c.disconnect(); } catch (Exception e) {}
      locale = rete <= mia;
      runOnUiThread(new Runnable() { public void run() { if (!isFinishing()) apri(); } });
    } }).start();
  }
  static String leggi(InputStream i) throws IOException { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[4096]; int n; while ((n = i.read(b)) > 0) o.write(b, 0, n); i.close(); return o.toString("UTF-8"); }
  static int numero(String s) { Matcher m = Pattern.compile("\\d+").matcher(s); return m.find() ? Integer.parseInt(m.group()) : 0; }

  void apri() {
    try { web = new WebView(this); } catch (Exception e) { vecchio(); return; }
    WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
    s.setUseWideViewPort(true); s.setLoadWithOverviewMode(true); s.setTextZoom(100); s.setSupportZoom(false); s.setBuiltInZoomControls(false);
    s.setAllowFileAccess(false); s.setAllowContentAccess(false);
    Matcher m = Pattern.compile("Chrome/(\\d+)").matcher(s.getUserAgentString()); if (m.find() && Integer.parseInt(m.group(1)) < 92) { vecchio(); return; }
    web.setBackgroundColor(0xff8f1420); web.setOverScrollMode(View.OVER_SCROLL_NEVER); web.setVerticalScrollBarEnabled(false); web.setHorizontalScrollBarEnabled(false);
    web.setLongClickable(false); web.setHapticFeedbackEnabled(false); web.setOnLongClickListener(new View.OnLongClickListener() { public boolean onLongClick(View v) { return true; } });
    web.setWebChromeClient(new WebChromeClient()); web.setWebViewClient(new Cliente());
    radice.addView(web, 0, new FrameLayout.LayoutParams(-1, -1)); web.requestFocus(); web.loadUrl(BASE + "index.html?touch=1"); if (!attiva) web.onPause();
  }
  void vecchio() {
    new AlertDialog.Builder(this).setTitle("Serve un aggiornamento").setMessage("Il componente \"Android System WebView\" (o Chrome) di questo dispositivo è troppo vecchio per il gioco. Aggiornalo dal Play Store e riapri l'app.").setCancelable(false)
      .setPositiveButton("Apri Play Store", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int i) { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=com.google.android.webview"))); } catch (Exception e) {} finish(); } })
      .setNegativeButton("Chiudi", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int i) { finish(); } }).show();
  }

  class Cliente extends WebViewClient {
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
      String u = r.getUrl().toString(); if (!locale || !u.startsWith(BASE)) return null;
      String p = r.getUrl().getPath().substring(Uri.parse(BASE).getPath().length()); if (p.length() == 0) p = "index.html";
      if (p.contains("..")) return null;
      try {
        WebResourceResponse w = new WebResourceResponse(tipo(p), testo(p) ? "utf-8" : null, new BufferedInputStream(getAssets().open("gioco/" + p), 65536));
        Map<String, String> h = new HashMap<String, String>(); h.put("Access-Control-Allow-Origin", "*"); h.put("Cache-Control", "no-store"); w.setResponseHeaders(h); return w;
      } catch (IOException e) { return null; }
    }
    @Override public boolean shouldOverrideUrlLoading(WebView v, String u) {
      if (u.startsWith(BASE)) return false;
      try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u))); } catch (Exception e) {} return true;
    }
    @Override public void onPageFinished(WebView v, String u) { if (attesa != null) { radice.removeView(attesa); attesa = null; } }
    // memoria finita o scheda video riavviata: il gioco si riapre da solo, più leggero (lo decide la pagina)
    public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
      radice.removeView(v); v.destroy(); web = null;
      if (++cadute > 2) { new AlertDialog.Builder(MainActivity.this).setTitle("Memoria insufficiente").setMessage("Chiudi le altre app e riapri il gioco.").setPositiveButton("Chiudi", new DialogInterface.OnClickListener() { public void onClick(DialogInterface x, int i) { finish(); } }).show(); return true; }
      if (attesa == null) mostraAttesa(); apri(); return true;
    }
  }
  static boolean testo(String p) { return p.endsWith(".html") || p.endsWith(".js") || p.endsWith(".json") || p.endsWith(".css"); }
  static String tipo(String p) {
    if (p.endsWith(".html")) return "text/html"; if (p.endsWith(".js")) return "text/javascript"; if (p.endsWith(".json")) return "application/json"; if (p.endsWith(".css")) return "text/css";
    if (p.endsWith(".webp")) return "image/webp"; if (p.endsWith(".jpg")) return "image/jpeg"; if (p.endsWith(".png")) return "image/png"; if (p.endsWith(".svg")) return "image/svg+xml"; if (p.endsWith(".woff2")) return "font/woff2"; if (p.endsWith(".wasm")) return "application/wasm";
    return "application/octet-stream";
  }
  void intero() { getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION); }
  @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) intero(); }
  @Override protected void onResume() { super.onResume(); attiva = true; if (web != null) { web.onResume(); web.resumeTimers(); } }
  @Override protected void onPause() { attiva = false; if (web != null) { web.onPause(); web.pauseTimers(); } super.onPause(); }
  @Override protected void onDestroy() { if (web != null) { web.resumeTimers(); radice.removeView(web); web.destroy(); web = null; } super.onDestroy(); }
  // tasto indietro: apre o chiude il menu di pausa; due volte di fila esce
  @Override public void onBackPressed() {
    long t = SystemClock.uptimeMillis(); if (t - indietro < 1800 || web == null) { finish(); return; } indietro = t;
    web.evaluateJavascript("dispatchEvent(new KeyboardEvent('keydown',{key:'p',bubbles:true}));dispatchEvent(new KeyboardEvent('keyup',{key:'p',bubbles:true}))", null);
    Toast.makeText(this, "Premi ancora indietro per uscire", Toast.LENGTH_SHORT).show();
  }
}
