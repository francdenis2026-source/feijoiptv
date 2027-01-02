package app.feijoflix;

import android.app.Activity;
import android.app.PictureInPictureParams;
import android.app.UiModeManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Rational;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Map;
import java.util.HashMap;
import java.util.Collections;

/** Abre as telas que vão dentro do APK (assets/web) e faz o que o site publicado faria. */
public class Principal extends Activity {
  /* não mude: a ativação de cada pessoa fica guardada neste endereço, que só existe aqui dentro */
  private static final String SITIO = "http://localhost/";
  private static final String GUIA = "https://www.open-epg.com/files/brazil.xml.gz";
  private static final Map<String, String> TIPOS = new HashMap<>();
  static {
    TIPOS.put("html", "text/html");
    TIPOS.put("js", "text/javascript");
    TIPOS.put("css", "text/css");
    TIPOS.put("svg", "image/svg+xml");
    TIPOS.put("png", "image/png");
    TIPOS.put("jpg", "image/jpeg");
    TIPOS.put("webp", "image/webp");
    TIPOS.put("ico", "image/x-icon");
    TIPOS.put("woff2", "font/woff2");
  }

  private FrameLayout raiz;
  private WebView tela;
  private View cheia;
  private WebChromeClient.CustomViewCallback aoFechar;

  @Override
  protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0)
      WebView.setWebContentsDebuggingEnabled(true);
    raiz = new FrameLayout(this);
    raiz.setFitsSystemWindows(true);
    tela = new WebView(this);
    tela.setBackgroundColor(0xFF08090E);
    raiz.addView(tela);
    setContentView(raiz);

    WebSettings s = tela.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    if (getSystemService(UiModeManager.class).getCurrentModeType()
        == Configuration.UI_MODE_TYPE_TELEVISION)
      s.setUserAgentString(s.getUserAgentString() + " AndroidTV (Android TV)");
    else tela.addJavascriptInterface(new TelaSemFio(), "FeijoTela");
    tela.setWebViewClient(new Paginas());
    tela.setWebChromeClient(new TelaCheia());
    if (getPackageManager().hasSystemFeature(PackageManager.FEATURE_PICTURE_IN_PICTURE))
      tela.addJavascriptInterface(new Janela(), "FeijoJanela");
    tela.loadUrl(SITIO);
  }

  /* O sistema, e não o WebView, pede autorização e escolhe a tela de destino. */
  private class TelaSemFio {
    @JavascriptInterface
    public void espelhar() {
      runOnUiThread(() -> {
        try {
          startActivity(new Intent(android.provider.Settings.ACTION_CAST_SETTINGS));
        } catch (ActivityNotFoundException | SecurityException e) {
          android.widget.Toast.makeText(Principal.this,
              "Abra os Ajustes rápidos e procure Transmitir ou Smart View.",
              android.widget.Toast.LENGTH_LONG).show();
        }
      });
    }
  }

  /* a janelinha por cima dos outros aplicativos; a página só pode pedir para abrir */
  private class Janela {
    @JavascriptInterface
    public void sobrepor() {
      runOnUiThread(
          () -> {
            try {
              enterPictureInPictureMode(
                  new PictureInPictureParams.Builder()
                      .setAspectRatio(new Rational(16, 9))
                      .build());
            } catch (IllegalStateException e) {
              /* a pessoa desligou essa permissão nos ajustes do aparelho */
            }
          });
    }
  }

  @Override
  public void onPictureInPictureModeChanged(boolean ligada, Configuration c) {
    super.onPictureInPictureModeChanged(ligada, c);
    tela.evaluateJavascript("window.naJanela&&window.naJanela(" + ligada + ")", null);
  }

  private class Paginas extends WebViewClient {
    @Override
    public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest p) {
      Uri u = p.getUrl();
      if (u.toString().equals(GUIA)) return guia();
      if (!"localhost".equals(u.getHost())) return null;
      String caminho = u.getPath() == null ? "/" : u.getPath();
      if (caminho.equals("/") || caminho.equals("/painel")) caminho = "/index.html";
      String tipo = TIPOS.get(caminho.substring(caminho.lastIndexOf('.') + 1));
      try {
        if (tipo == null) return falha(404, "Not Found");
        return new WebResourceResponse(tipo, "utf-8", getAssets().open("web" + caminho));
      } catch (IOException e) {
        return falha(404, "Not Found");
      }
    }

    /* só as telas do aplicativo abrem aqui; WhatsApp, e-mail e outros sites vão para fora */
    @Override
    public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest p) {
      Uri u = p.getUrl();
      if (!p.isForMainFrame() || "localhost".equals(u.getHost())) return false;
      if ("https".equals(u.getScheme()) || "mailto".equals(u.getScheme()))
        try {
          startActivity(new Intent(Intent.ACTION_VIEW, u));
        } catch (ActivityNotFoundException e) {
          /* aparelho sem navegador, como algumas TVs */
        }
      return true;
    }

    /* o sistema encerrou a página por falta de memória: abre de novo em vez de fechar */
    @Override
    public boolean onRenderProcessGone(WebView v, android.webkit.RenderProcessGoneDetail d) {
      recreate();
      return true;
    }
  }

  /* a página não pode ler o guia direto da fonte (CORS); o aplicativo pode */
  private static WebResourceResponse guia() {
    try {
      HttpURLConnection c = (HttpURLConnection) new URL(GUIA).openConnection();
      c.setConnectTimeout(15000);
      c.setReadTimeout(20000);
      c.setRequestProperty("Accept-Encoding", "identity");
      if (c.getResponseCode() != 200) return falha(502, "Bad Gateway");
      return new WebResourceResponse(
          "application/gzip",
          null,
          200,
          "OK",
          Collections.singletonMap("Access-Control-Allow-Origin", "*"),
          c.getInputStream());
    } catch (IOException e) {
      return falha(502, "Bad Gateway");
    }
  }

  private static WebResourceResponse falha(int codigo, String motivo) {
    return new WebResourceResponse(
        "text/plain", "utf-8", codigo, motivo, Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
  }

  private class TelaCheia extends WebChromeClient {
    @Override
    public void onShowCustomView(View v, CustomViewCallback c) {
      if (cheia != null) {
        c.onCustomViewHidden();
        return;
      }
      cheia = v;
      aoFechar = c;
      raiz.addView(v);
      barras(false);
    }

    @Override
    public void onHideCustomView() {
      if (cheia == null) return;
      raiz.removeView(cheia);
      cheia = null;
      aoFechar.onCustomViewHidden();
      barras(true);
    }
  }

  @SuppressWarnings("deprecation")
  private void barras(boolean mostrar) {
    raiz.setFitsSystemWindows(mostrar);
    if (!mostrar) raiz.setPadding(0, 0, 0, 0);
    if (Build.VERSION.SDK_INT >= 30) {
      WindowInsetsController c = getWindow().getInsetsController();
      if (c == null) return;
      c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
      if (mostrar) c.show(WindowInsets.Type.systemBars());
      else c.hide(WindowInsets.Type.systemBars());
    } else
      getWindow()
          .getDecorView()
          .setSystemUiVisibility(
              mostrar
                  ? View.SYSTEM_UI_FLAG_VISIBLE
                  : View.SYSTEM_UI_FLAG_FULLSCREEN
                      | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                      | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    raiz.requestApplyInsets();
  }

  /* o player resolve o Voltar (fecha o canal, a lista...); quando não há o que fechar, sai */
  @Override
  @SuppressWarnings("deprecation")
  public void onBackPressed() {
    tela.evaluateJavascript(
        "window.voltar?window.voltar():location.pathname!=='/'&&(location.href='/',true)",
        r -> {
          if (!"true".equals(r)) finish();
        });
  }

  @Override
  protected void onPause() {
    if (!isInPictureInPictureMode()) tela.onPause();
    super.onPause();
  }

  /* a janelinha foi fechada, ou a tela do aparelho apagou */
  @Override
  protected void onStop() {
    tela.onPause();
    super.onStop();
  }

  @Override
  protected void onStart() {
    super.onStart();
    tela.onResume();
  }

  @Override
  protected void onResume() {
    super.onResume();
    tela.onResume();
  }

  @Override
  protected void onDestroy() {
    raiz.removeAllViews();
    tela.destroy();
    super.onDestroy();
  }
}
