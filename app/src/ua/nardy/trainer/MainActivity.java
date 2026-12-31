package ua.nardy.trainer;
import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebView;
public class MainActivity extends Activity {
  private WebView web;
  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    web = new WebView(this);
    web.setBackgroundColor(0xFFCFE0C4);
    web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
    web.getSettings().setJavaScriptEnabled(true);
    web.getSettings().setDomStorageEnabled(true);
    web.addJavascriptInterface(new Bars(), "NardyApp");
    setContentView(web);
    web.loadUrl("file:///android_asset/index.html");
  }
  /** Lets the bundled page match the system bars to its colours. */
  private class Bars {
    @JavascriptInterface public void bar(final String colour) {
      runOnUiThread(new Runnable() { @Override public void run() {
        try { int c = Color.parseColor(colour); getWindow().setStatusBarColor(c); getWindow().setNavigationBarColor(c); } catch (IllegalArgumentException e) { }
      }});
    }
  }
  @Override protected void onPause() { super.onPause(); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
  @Override public void onBackPressed() {
    web.evaluateJavascript("window.onBack?onBack():false", new ValueCallback<String>() {
      @Override public void onReceiveValue(String v) { if (!"true".equals(v)) finish(); }
    });
  }
}
