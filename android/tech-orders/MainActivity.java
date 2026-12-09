package com.zgr.techorders;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.database.Cursor;
import android.provider.OpenableColumns;
import android.graphics.Color;
import android.net.Uri;
import android.net.http.SslError;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Base64;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.SslErrorHandler;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;
import java.io.OutputStream;

/** Local-built wrapper. No credentials, analytics, customer records or third-party SDK. */
public final class MainActivity extends Activity {
    private static final String APP_URL = "https://zgr-cv.pages.dev/?workspace=tech-orders";
    private static final String HOST = "zgr-cv.pages.dev";
    private static final int PICK_LOGO=11, SAVE_EXCEL=12;
    private WebView web;
    private ProgressBar progress;
    private LinearLayout error;
    private ValueCallback<Uri[]> fileCallback;
    private byte[] pendingExport;
    private long lastGesture;
    private boolean pageFailed;
    private TextView notice;
    private Button update;
    private String webVersion="indisponible";
    private String providerName="com.google.android.webview";
    private int loadGeneration;
    private int probeAttempt;

    private boolean sameOrigin(Uri uri) {
        return uri!=null && "https".equals(uri.getScheme()) && HOST.equals(uri.getHost())
            && (uri.getPort()==-1||uri.getPort()==443) && uri.getUserInfo()==null;
    }
    private boolean trustedPage() {
        if(web==null)return false;
        Uri uri=Uri.parse(web.getUrl()==null?"":web.getUrl());
        return sameOrigin(uri) && "/".equals(uri.getPath()) && "tech-orders".equals(uri.getQueryParameter("workspace"));
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        LinearLayout root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setBackgroundColor(Color.WHITE);
        root.setOnApplyWindowInsetsListener((view,insets)->{
            if(android.os.Build.VERSION.SDK_INT>=30){android.graphics.Insets b=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());view.setPadding(b.left,b.top,b.right,b.bottom);}
            else view.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
            return insets;
        });
        setContentView(root);
        progress=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);progress.setIndeterminate(true);
        root.addView(progress,new LinearLayout.LayoutParams(-1,6));
        error=new LinearLayout(this);error.setOrientation(LinearLayout.VERTICAL);error.setPadding(32,32,32,32);error.setVisibility(View.GONE);
        android.content.pm.PackageInfo provider=WebView.getCurrentWebViewPackage();
        webVersion=provider==null?"indisponible":provider.versionName;
        if(provider!=null)providerName=provider.packageName;
        notice=new TextView(this);notice.setTextSize(16);error.addView(notice);
        Button retry=new Button(this);retry.setText("Réessayer");retry.setOnClickListener(v->{if(web==null)recreate();else loadApp();});error.addView(retry);root.addView(error);
        update=new Button(this);update.setText("Vérifier le composant WebView");update.setVisibility(View.GONE);update.setOnClickListener(v->{try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse("https://play.google.com/store/apps/details?id="+providerName)));}catch(Exception ignored){Toast.makeText(this,"Ouvrez le Play Store et recherchez Android System WebView.",Toast.LENGTH_LONG).show();}});error.addView(update);
        web=new WebView(this);root.addView(web,new LinearLayout.LayoutParams(-1,0,1));
        WebView.setWebContentsDebuggingEnabled(false);
        WebSettings settings=web.getSettings();settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);settings.setAllowFileAccessFromFileURLs(false);settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setAllowContentAccess(true); // Only user-selected content URIs are passed by the file picker.
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);settings.setSafeBrowsingEnabled(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);settings.setSupportMultipleWindows(false);
        settings.setUseWideViewPort(true);settings.setLoadWithOverviewMode(true);settings.setBuiltInZoomControls(false);settings.setTextZoom(100);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        web.setOnTouchListener((view,event)->{if(event.getAction()==MotionEvent.ACTION_UP)lastGesture=SystemClock.elapsedRealtime();return false;});
        web.setOnKeyListener((view,key,event)->{lastGesture=SystemClock.elapsedRealtime();return false;});
        web.addJavascriptInterface(new ExportBridge(),"ZgrTechAndroid");
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
                Uri uri=request.getUrl();
                if(sameOrigin(uri)&&"/".equals(uri.getPath())){
                    if(!"tech-orders".equals(uri.getQueryParameter("workspace")))view.loadUrl(APP_URL);
                    else return false;
                    return true;
                }
                if(request.hasGesture()&&"https".equals(uri.getScheme())){
                    try{startActivity(new Intent(Intent.ACTION_VIEW,uri).addCategory(Intent.CATEGORY_BROWSABLE));}catch(Exception ignored){Toast.makeText(MainActivity.this,"Aucun navigateur disponible.",Toast.LENGTH_SHORT).show();}
                }
                return true;
            }
            @Override public void onPageStarted(WebView view,String url,android.graphics.Bitmap icon){loadGeneration++;probeAttempt=0;pageFailed=false;progress.setVisibility(View.VISIBLE);view.removeCallbacks(startupCheck);view.postDelayed(startupCheck,20000);}
            @Override public void onPageFinished(WebView view,String url){progress.setVisibility(View.GONE);if(!pageFailed){error.setVisibility(View.GONE);view.setVisibility(View.VISIBLE);view.removeCallbacks(startupCheck);view.post(startupCheck);}}
            @Override public void onReceivedSslError(WebView view,SslErrorHandler handler,SslError sslError){handler.cancel();showError("Certificat HTTPS non valide. Vérifiez la date/heure et essayez un autre réseau. La connexion a été bloquée pour protéger vos données.",false);}
            @Override public void onReceivedError(WebView view,WebResourceRequest request,WebResourceError failure){if(request.isForMainFrame())showError(ConnectionPolicy.failure(failure.getErrorCode()),false);}
            @Override public void onReceivedHttpError(WebView view,WebResourceRequest request,WebResourceResponse response){if(request.isForMainFrame())showError(ConnectionPolicy.http(response.getStatusCode()),false);}
            @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail){
                view.removeCallbacks(startupCheck);((android.view.ViewGroup)view.getParent()).removeView(view);view.removeJavascriptInterface("ZgrTechAndroid");view.destroy();web=null;showError("Le moteur d’affichage s’est arrêté. Réessayez pour le relancer sans effacer votre session. Si cela se répète, vérifiez le composant WebView.",true);return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> callback,FileChooserParams params){
                if(!trustedPage())return false;
                if(fileCallback!=null)fileCallback.onReceiveValue(null);fileCallback=callback;
                Intent picker=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                picker.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"image/png","image/jpeg","image/jpg","image/x-png","image/webp","image/svg+xml","application/octet-stream"});
                try{startActivityForResult(picker,PICK_LOGO);}catch(Exception ignored){fileCallback.onReceiveValue(null);fileCallback=null;}
                return true;
            }
        });
        loadApp();
    }
    private final Runnable startupCheck=()->{
        if(web==null||pageFailed||isFinishing())return;
        final int generation=loadGeneration;
        web.evaluateJavascript("(function(){var r=document.getElementById('root');return !!r&&r.children.length>0&&!document.getElementById('zgr-startup');})()",ready->{
            if(web==null||pageFailed||generation!=loadGeneration||isFinishing())return;
            if("true".equals(ready)){progress.setVisibility(View.GONE);return;}
            if(++probeAttempt<6){web.postDelayed(this.startupCheck,20000);return;}
            // A slow bundle is not evidence of an obsolete WebView. Do not hide
            // the web recovery screen: a late response can still finish mounting.
            progress.setVisibility(View.GONE);
            Toast.makeText(this,"Chargement prolongé. Vérifiez Internet puis réessayez si nécessaire.",Toast.LENGTH_LONG).show();
        });
    };
    private void loadApp(){error.setVisibility(View.GONE);web.setVisibility(View.VISIBLE);web.loadUrl(APP_URL);}
    private void showError(String reason,boolean engine){pageFailed=true;progress.setVisibility(View.GONE);if(web!=null){web.removeCallbacks(startupCheck);web.setVisibility(View.GONE);}notice.setText("ZGR Tech Orders 1.0.5\n\n"+reason+"\n\nWebView : "+webVersion+"\nVos commandes cloud et votre session ne sont pas effacées.");update.setVisibility(engine?View.VISIBLE:View.GONE);error.setVisibility(View.VISIBLE);}
    private boolean acceptedLogo(Uri selected){
        if(!"content".equals(selected.getScheme()))return false;
        try {
            String type=getContentResolver().getType(selected), name="";
            try(Cursor cursor=getContentResolver().query(selected,new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE},null,null,null)){
                if(cursor!=null&&cursor.moveToFirst()){
                    int n=cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME),s=cursor.getColumnIndex(OpenableColumns.SIZE);
                    if(n>=0)name=cursor.getString(n);
                    if(s>=0&&!cursor.isNull(s)&&(cursor.getLong(s)<=0||cursor.getLong(s)>4*1024*1024))return false;
                }
            }
            if("image/png".equals(type)||"image/x-png".equals(type)||"image/jpeg".equals(type)||"image/jpg".equals(type)||"image/webp".equals(type)||"image/svg+xml".equals(type))return true;
            return (type==null||"application/octet-stream".equals(type))&&name!=null&&name.toLowerCase(java.util.Locale.ROOT).matches(".*\\.(png|jpe?g|webp|svg)$");
        } catch(Exception ignored){return false;}
    }
    public final class ExportBridge {
        @JavascriptInterface public void saveExcel(final String encoded){
            if(encoded==null||encoded.length()>14*1024*1024)return;
            runOnUiThread(()->{
                if(!trustedPage()||SystemClock.elapsedRealtime()-lastGesture>30000||pendingExport!=null)return;
                try{
                    byte[] data=Base64.decode(encoded,Base64.DEFAULT);
                    if(data.length<4||data.length>10*1024*1024||data[0]!=0x50||data[1]!=0x4b)return;
                    pendingExport=data;
                    Intent save=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet").putExtra(Intent.EXTRA_TITLE,"zgr-tech-orders.xlsx");
                    startActivityForResult(save,SAVE_EXCEL);
                }catch(Exception ignored){pendingExport=null;Toast.makeText(MainActivity.this,"Export impossible. Réessayez.",Toast.LENGTH_SHORT).show();}
            });
        }
    }
    @Override protected void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
        if(code==PICK_LOGO&&fileCallback!=null){
            Uri selected=result==RESULT_OK&&data!=null?data.getData():null;
            if(selected!=null&&!acceptedLogo(selected)){selected=null;Toast.makeText(this,"Choisissez un PNG, JPG, WebP ou SVG non vide de 4 Mo maximum.",Toast.LENGTH_LONG).show();}
            fileCallback.onReceiveValue(selected==null?null:new Uri[]{selected});fileCallback=null;
        }
        if(code==SAVE_EXCEL){
            byte[] bytes=pendingExport;pendingExport=null;
            if(result==RESULT_OK&&data!=null&&data.getData()!=null&&bytes!=null){
                try(OutputStream out=getContentResolver().openOutputStream(data.getData())){if(out==null)throw new java.io.IOException();out.write(bytes);Toast.makeText(this,"Excel enregistré.",Toast.LENGTH_SHORT).show();}
                catch(Exception ignored){Toast.makeText(this,"Le fichier n’a pas pu être enregistré.",Toast.LENGTH_LONG).show();}
            }
        }
    }
    @Override public void onBackPressed(){new AlertDialog.Builder(this).setTitle("Fermer ZGR Tech Orders ?").setMessage("Les saisies non enregistrées seront perdues.").setNegativeButton("Continuer",null).setPositiveButton("Fermer",(dialog,which)->finish()).show();}
    @Override protected void onPause(){super.onPause();if(web!=null)web.onPause();CookieManager.getInstance().flush();}
    @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();}
    @Override protected void onDestroy(){pendingExport=null;if(fileCallback!=null)fileCallback.onReceiveValue(null);if(web!=null){web.removeCallbacks(startupCheck);web.removeJavascriptInterface("ZgrTechAndroid");web.destroy();}super.onDestroy();}
}
