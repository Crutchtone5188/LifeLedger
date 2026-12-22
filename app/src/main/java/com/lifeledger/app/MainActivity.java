package com.lifeledger.app;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.content.res.Configuration;
import android.graphics.Insets;
import android.os.Build;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private WebView web;
    private String pendingExport;
    private boolean authInFlight=false, unlocked=false, enabling=false, pageLoaded=false;
    private long pausedAt=0;
    private String notificationId, sharedTitle, sharedBody, routeId;
    private android.speech.SpeechRecognizer voice4;
    private boolean scanning4=false;
    private void acceptIncoming(Intent i){
        notificationId=i.getStringExtra("objective");
        routeId=i.getStringExtra("ll4-route");
        if(Intent.ACTION_SEND.equals(i.getAction())&&"text/plain".equals(i.getType())){
            CharSequence t=i.getCharSequenceExtra(Intent.EXTRA_TEXT);String subject=i.getStringExtra(Intent.EXTRA_SUBJECT);
            if(t!=null){String v=t.toString();sharedBody=v.substring(0,Math.min(1000,v.length()));sharedTitle=subject==null?"":subject.substring(0,Math.min(100,subject.length()));}
        }
    }
    private void calendarFailure(final String message){runOnUiThread(new Runnable(){public void run(){web.evaluateJavascript("window.lifeLedgerCalendarError("+JSONObject.quote(message)+")",null);}});}
    private void queryCalendar(){
        new Thread(new Runnable(){public void run(){
            try{
                java.time.ZoneId local=java.time.ZoneId.systemDefault();
                java.time.LocalDate now=java.time.LocalDate.now(local);
                long start=now.atStartOfDay(local).toInstant().toEpochMilli(),end=now.plusDays(30).atStartOfDay(local).toInstant().toEpochMilli();
                android.net.Uri.Builder uri=android.provider.CalendarContract.Instances.CONTENT_URI.buildUpon();
                android.content.ContentUris.appendId(uri,start);android.content.ContentUris.appendId(uri,end);
                String[] projection={"event_id","begin","title","allDay","calendar_displayName"};
                final JSONArray data=new JSONArray();
                try(android.database.Cursor cursor=getContentResolver().query(uri.build(),projection,"visible=1 AND deleted=0",null,"begin ASC")){
                    if(cursor==null){calendarFailure("Calendar provider is unavailable.");return;}
                    while(cursor.moveToNext()&&data.length()<250){
                        long epoch=cursor.getLong(1);boolean allDay=cursor.getInt(3)!=0;
                        java.time.ZonedDateTime date=java.time.Instant.ofEpochMilli(epoch).atZone(allDay?java.time.ZoneOffset.UTC:local);
                        if(date.toLocalDate().isBefore(now)||!date.toLocalDate().isBefore(now.plusDays(30)))continue;
                        JSONObject e=new JSONObject();String title=cursor.getString(2),cal=cursor.getString(4);
                        e.put("eventId",Long.toString(cursor.getLong(0)));e.put("start",Long.toString(epoch));e.put("title",title==null?"Calendar appointment":title.substring(0,Math.min(100,title.length())));e.put("date",date.toLocalDate().toString());e.put("time",allDay?"":date.format(java.time.format.DateTimeFormatter.ofPattern("h:mm a",java.util.Locale.US)));e.put("calendar",cal==null?"Calendar":cal.substring(0,Math.min(80,cal.length())));data.put(e);
                    }
                }
                runOnUiThread(new Runnable(){public void run(){web.evaluateJavascript("window.receiveLifeLedgerCalendar("+JSONObject.quote(data.toString())+")",null);}});
            }catch(Exception e){calendarFailure("Calendar could not be read. Check Android calendar permission and account synchronization.");}
        }}).start();
    }

    private long lockDelay(){return getSharedPreferences("privacy",MODE_PRIVATE).getInt("delay",30)*1000L;}
    private boolean lockEnabled(){return getSharedPreferences("privacy",MODE_PRIVATE).getBoolean("lock",false);}
    private void finishAuth(boolean ok){
        authInFlight=false;
        if(ok){unlocked=true;getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE);if(enabling)getSharedPreferences("privacy",MODE_PRIVATE).edit().putBoolean("lock",true).apply();web.setVisibility(View.VISIBLE);pausedAt=0;deliverAction();web.evaluateJavascript("render()",null);}
        else if(lockEnabled()){finish();}else web.setVisibility(View.VISIBLE);
        enabling=false;
    }
    private void authenticate(boolean enable){
        if(authInFlight)return;
        android.app.KeyguardManager km=getSystemService(android.app.KeyguardManager.class);
        if(!km.isDeviceSecure()){Toast.makeText(this,"Set an Android screen lock first",Toast.LENGTH_LONG).show();if(lockEnabled()){finish();}return;}
        enabling=enable;authInFlight=true;
        if(!enable)web.setVisibility(View.INVISIBLE);
        if(Build.VERSION.SDK_INT>=30){
            try{
                android.hardware.biometrics.BiometricPrompt prompt=new android.hardware.biometrics.BiometricPrompt.Builder(this)
                    .setTitle("Unlock LifeLedger").setSubtitle("Verify your identity")
                    .setAllowedAuthenticators(android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_STRONG|android.hardware.biometrics.BiometricManager.Authenticators.DEVICE_CREDENTIAL).build();
                prompt.authenticate(new android.os.CancellationSignal(),getMainExecutor(),new android.hardware.biometrics.BiometricPrompt.AuthenticationCallback(){
                    @Override public void onAuthenticationSucceeded(android.hardware.biometrics.BiometricPrompt.AuthenticationResult r){finishAuth(true);}
                    @Override public void onAuthenticationError(int code,CharSequence message){finishAuth(false);}
                });return;
            }catch(Exception ignored){}
        }
        Intent i=km.createConfirmDeviceCredentialIntent("Unlock LifeLedger","Verify your Android screen lock");
        if(i==null){finishAuth(false);return;}startActivityForResult(i,21);
    }
    @Override protected void onResume(){super.onResume();if(lockEnabled()&&(!unlocked||pausedAt>0&&android.os.SystemClock.elapsedRealtime()-pausedAt>lockDelay())&&!authInFlight)authenticate(false);if(pageLoaded&&web!=null)web.evaluateJavascript("if(window.refreshLifeLedgerFinance)window.refreshLifeLedgerFinance()",null);}
    @Override protected void onPause(){super.onPause();stopVoice4();pausedAt=android.os.SystemClock.elapsedRealtime();}
    private void deliverAction(){
        if(!pageLoaded||(lockEnabled()&&(!unlocked||authInFlight||(pausedAt!=0&&android.os.SystemClock.elapsedRealtime()-pausedAt>lockDelay()))))return;
        if(routeId!=null){String route=routeId;routeId=null;if(route.matches("home|records|calendar|money|missions|inbox|systems6"))web.evaluateJavascript("if(window.openLifeLedgerRoute4)window.openLifeLedgerRoute4("+JSONObject.quote(route)+")",null);}
        if(notificationId!=null){String id=notificationId;notificationId=null;web.evaluateJavascript("if(window.completeFromNotification)window.completeFromNotification("+JSONObject.quote(id)+")",null);}
        if(sharedBody!=null){String title=sharedTitle,body=sharedBody;sharedTitle=null;sharedBody=null;web.evaluateJavascript("if(window.receiveLifeLedgerSharedText)window.receiveLifeLedgerSharedText("+JSONObject.quote(title)+","+JSONObject.quote(body)+")",null);}
    }
    @Override protected void onNewIntent(Intent i){super.onNewIntent(i);setIntent(i);acceptIncoming(i);deliverAction();}

    private static final String HOME = "file:///android_asset/index.html";
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        FrameLayout root = new FrameLayout(this);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(-1,-1));
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 30) root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener(){ public WindowInsets onApplyWindowInsets(View v,WindowInsets insets){
            Insets i = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(i.left,i.top,i.right,i.bottom);
            return WindowInsets.CONSUMED;
        }});
        else root.setFitsSystemWindows(true);
        root.requestApplyInsets();
        web.setBackgroundColor((getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES?0xff151d18:0xfff4f6f1);
        WebSettings s=web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setAllowFileAccessFromFileURLs(false); s.setAllowUniversalAccessFromFileURLs(false);
        s.setBlockNetworkLoads(true); s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW); s.setJavaScriptCanOpenWindowsAutomatically(false);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient(){
            @Override public void onPageFinished(WebView v,String url){if(url.startsWith(HOME)){pageLoaded=true;deliverAction();}}
            @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail){
                pageLoaded=false;long stamp=System.currentTimeMillis();android.content.SharedPreferences p=getSharedPreferences("recovery",MODE_PRIVATE);long prev=p.getLong("crash",0);p.edit().putLong("crash",stamp).putInt("count",p.getInt("count",0)+1).apply();
                android.view.ViewGroup parent=(android.view.ViewGroup)view.getParent();if(parent!=null)parent.removeView(view);view.destroy();web=null;
                if(stamp-prev<10000){Toast.makeText(MainActivity.this,"Reopen LifeLedger to recover",Toast.LENGTH_LONG).show();finish();}else recreate();return true;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
                String url=request.getUrl().toString();
                return !(url.equals(HOME)||url.startsWith(HOME+"#")||url.equals("file:///android_asset/privacy.html"));
            }
        });
        web.addJavascriptInterface(new Bridge(),"LifeLedgerNative");
        acceptIncoming(getIntent());if(lockEnabled()){web.setVisibility(View.INVISIBLE);getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE);}web.loadUrl(HOME);
        ReminderReceiver.channel(this);
    }
    @Override public void onBackPressed(){if(web==null){super.onBackPressed();return;}web.evaluateJavascript("Boolean(window.LL4?.closeTopDialog?.())",result->{if(!"true".equals(result)){if(web!=null&&web.canGoBack())web.goBack();else super.onBackPressed();}});}
    private boolean validServicePackage(String p){return p!=null&&p.length()<=200&&p.matches("[A-Za-z][A-Za-z0-9_]*(?:[.][A-Za-z0-9_]+)+")&&!p.equals(getPackageName());}
    private void voiceResult4(String text,String error){
        if(web!=null)web.evaluateJavascript("if(window.receiveLifeLedgerVoice4)window.receiveLifeLedgerVoice4("+JSONObject.quote(text)+","+JSONObject.quote(error)+")",null);
    }
    private void stopVoice4(){if(voice4!=null){try{voice4.cancel();voice4.destroy();}catch(Exception ignored){}voice4=null;}}
    private void startVoice4(){
        if(Build.VERSION.SDK_INT<31||!android.speech.SpeechRecognizer.isOnDeviceRecognitionAvailable(this)){voiceResult4("","On-device speech recognition is unavailable. Type or use your keyboard's dictation if preferred.");return;}
        if(checkSelfPermission(Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},61);return;}
        stopVoice4();
        try{
            voice4=android.speech.SpeechRecognizer.createOnDeviceSpeechRecognizer(this);
            final android.speech.SpeechRecognizer recognition=voice4;
            voice4.setRecognitionListener(new android.speech.RecognitionListener(){
                public void onReadyForSpeech(Bundle p){} public void onBeginningOfSpeech(){} public void onRmsChanged(float v){} public void onBufferReceived(byte[] b){} public void onEndOfSpeech(){} public void onPartialResults(Bundle b){} public void onEvent(int i,Bundle b){}
                public void onError(int code){if(voice4!=recognition)return;stopVoice4();voiceResult4("","Offline speech could not be recognized. Check that your device has an offline language model.");}
                public void onResults(Bundle b){if(voice4!=recognition)return;java.util.ArrayList<String> a=b.getStringArrayList(android.speech.SpeechRecognizer.RESULTS_RECOGNITION);String v=a==null||a.isEmpty()?"":a.get(0);stopVoice4();voiceResult4(v.substring(0,Math.min(3000,v.length())),v.isEmpty()?"No speech captured.":"");}
            });
            Intent request=new Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            request.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL,android.speech.RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            request.putExtra(android.speech.RecognizerIntent.EXTRA_PREFER_OFFLINE,true);
            request.putExtra(android.speech.RecognizerIntent.EXTRA_MAX_RESULTS,1);
            voice4.startListening(request);
        }catch(Exception e){stopVoice4();voiceResult4("","On-device speech is unavailable.");}
    }
    private File scanFile4(){File dir=new File(getCacheDir(),"scan");dir.mkdirs();return new File(dir,"capture.jpg");}
    private void scanResult4(String text,String photo,String error){runOnUiThread(()->{
        scanning4=false;try{scanFile4().delete();}catch(Exception ignored){}
        if(web!=null)web.evaluateJavascript("if(window.receiveLifeLedgerScan4)window.receiveLifeLedgerScan4("+JSONObject.quote(text)+","+JSONObject.quote(photo)+","+JSONObject.quote(error)+")",null);
    });}
    private void requestScan4(boolean camera){
        if(scanning4)return;
        try{
            if(camera){File f=scanFile4();if(f.exists())f.delete();android.net.Uri u=androidx.core.content.FileProvider.getUriForFile(this,getPackageName()+".scanner",f);Intent i=new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE);i.putExtra(android.provider.MediaStore.EXTRA_OUTPUT,u);i.setClipData(android.content.ClipData.newRawUri("scan",u));i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION|Intent.FLAG_GRANT_READ_URI_PERMISSION);startActivityForResult(i,52);}
            else {Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType("image/*");startActivityForResult(i,51);}
            scanning4=true;
        }catch(Exception e){scanning4=false;scanResult4("","","No compatible camera or image picker.");}
    }
    private final class Bridge {
        @JavascriptInterface public boolean saveSnapshot5(String json,boolean manual){return SnapshotStore.save(MainActivity.this,json,manual);}
        @JavascriptInterface public String listSnapshots5(){return SnapshotStore.list(MainActivity.this);}
        @JavascriptInterface public String readSnapshot5(String name){return SnapshotStore.read(MainActivity.this,name);}
        @JavascriptInterface public boolean clearSnapshots5(){return SnapshotStore.clear(MainActivity.this);}
        @JavascriptInterface public int rendererCrashes5(){return getSharedPreferences("recovery",MODE_PRIVATE).getInt("count",0);}
        @JavascriptInterface public int getLockDelay5(){return getSharedPreferences("privacy",MODE_PRIVATE).getInt("delay",30);}
        @JavascriptInterface public void setLockDelay5(int seconds){if(seconds==0||seconds==30||seconds==120)getSharedPreferences("privacy",MODE_PRIVATE).edit().putInt("delay",seconds).apply();}
        @JavascriptInterface public void openConnect5(){runOnUiThread(()->{try{android.net.Uri uri=android.net.Uri.parse("https://lifeledger-connect-goals.goodnova16384.chatgpt.site/");new androidx.browser.customtabs.CustomTabsIntent.Builder().setShowTitle(true).build().launchUrl(MainActivity.this,uri);}catch(Exception e){openExternalService("","https://lifeledger-connect-goals.goodnova16384.chatgpt.site/");}});}

        @JavascriptInterface public String backupCrypto4(String raw,String password,boolean decrypt){return BackupCrypto.process(raw,password,decrypt);}
        @JavascriptInterface public void voiceCapture4(){runOnUiThread(()->startVoice4());}
        @JavascriptInterface public void cancelVoice4(){runOnUiThread(()->stopVoice4());}
        @JavascriptInterface public void scanDocument4(boolean camera){runOnUiThread(()->requestScan4(camera));}

        @JavascriptInterface public String moneyAlertState(){return MoneyListener.state(MainActivity.this);}
        @JavascriptInterface public void setMoneyAlertSource(String pkg,boolean enabled){MoneyListener.setSource(MainActivity.this,pkg,enabled);}
        @JavascriptInterface public void dismissMoneyAlert(String id){if(id!=null&&id.length()<=80)MoneyListener.queue(MainActivity.this,id);}
        @JavascriptInterface public void clearMoneyAlerts(){MoneyListener.disableAndClear(MainActivity.this);}
        @JavascriptInterface public void openMoneyAlertSettings(){runOnUiThread(()->{
            try{startActivity(new Intent(android.provider.Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS));}
            catch(Exception e){Toast.makeText(MainActivity.this,"Open Android Settings → Special app access → Notification access.",Toast.LENGTH_LONG).show();}
        });}

        @JavascriptInterface public void listInstalledServices(){runOnUiThread(new Runnable(){public void run(){
            final JSONArray result=new JSONArray();
            try {
                Intent query=new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
                java.util.List<android.content.pm.ResolveInfo> all=getPackageManager().queryIntentActivities(query,0);
                java.util.TreeMap<String,String> labels=new java.util.TreeMap<String,String>();
                for(android.content.pm.ResolveInfo info:all){
                    if(info.activityInfo==null||!info.activityInfo.exported)continue;String pkg=info.activityInfo.packageName;if(pkg.equals(getPackageName())||!validServicePackage(pkg))continue;
                    CharSequence label=info.loadLabel(getPackageManager());String name=label==null?pkg:label.toString().trim();if(name.isEmpty())name=pkg;labels.put(pkg,name.substring(0,Math.min(80,name.length())));
                }
                java.util.List<java.util.Map.Entry<String,String>> sorted=new java.util.ArrayList<java.util.Map.Entry<String,String>>(labels.entrySet());
                java.util.Collections.sort(sorted,new java.util.Comparator<java.util.Map.Entry<String,String>>(){public int compare(java.util.Map.Entry<String,String> a,java.util.Map.Entry<String,String> b){return a.getValue().compareToIgnoreCase(b.getValue());}});
                for(java.util.Map.Entry<String,String> item:sorted){if(result.length()>=1000)break;JSONObject o=new JSONObject();o.put("pkg",item.getKey());o.put("name",item.getValue());result.put(o);}
            }catch(Exception ignored){}
            web.evaluateJavascript("window.receiveLifeLedgerInstalledApps("+JSONObject.quote(result.toString())+")",null);
        }});}
        @JavascriptInterface public void openExternalService(final String pkg,final String url){runOnUiThread(new Runnable(){public void run(){
            if(validServicePackage(pkg)){
                try{Intent launch=getPackageManager().getLaunchIntentForPackage(pkg);if(launch!=null){startActivity(launch);return;}}catch(Exception ignored){}
            }
            try{if(url!=null&&url.length()<=500){java.net.URI parsed=new java.net.URI(url);String host=parsed.getHost();if("https".equalsIgnoreCase(parsed.getScheme())&&host!=null&&host.contains(".")&&!host.endsWith(".local")&&parsed.getRawUserInfo()==null&&parsed.getPort()==-1){
                Intent open=new Intent(Intent.ACTION_VIEW,android.net.Uri.parse(url));open.addCategory(Intent.CATEGORY_BROWSABLE);startActivity(open);return;
            }}}catch(Exception ignored){}
            Toast.makeText(MainActivity.this,"App not installed or website unavailable. Choose another shortcut.",Toast.LENGTH_LONG).show();
        }});}

        @JavascriptInterface public void readCalendar(){runOnUiThread(new Runnable(){public void run(){
            if(checkSelfPermission(Manifest.permission.READ_CALENDAR)!=PackageManager.PERMISSION_GRANTED)requestPermissions(new String[]{Manifest.permission.READ_CALENDAR},31);else queryCalendar();
        }});}
        @JavascriptInterface public void addCalendarEvent(String title,String day){runOnUiThread(new Runnable(){public void run(){
            try{if(title==null||title.trim().isEmpty()||title.length()>100)return;java.time.LocalDate date=java.time.LocalDate.parse(day);long start=date.atStartOfDay(java.time.ZoneOffset.UTC).toInstant().toEpochMilli();
                Intent i=new Intent(Intent.ACTION_INSERT,android.provider.CalendarContract.Events.CONTENT_URI);i.putExtra(android.provider.CalendarContract.Events.TITLE,title);i.putExtra(android.provider.CalendarContract.EXTRA_EVENT_ALL_DAY,true);i.putExtra(android.provider.CalendarContract.EXTRA_EVENT_BEGIN_TIME,start);i.putExtra(android.provider.CalendarContract.EXTRA_EVENT_END_TIME,start+86400000L);startActivity(i);
            }catch(Exception e){Toast.makeText(MainActivity.this,"No compatible calendar editor available",Toast.LENGTH_LONG).show();}
        }});}
        @JavascriptInterface public void shareText(String title,String body){runOnUiThread(new Runnable(){public void run(){
            if(title==null||body==null||title.length()>100||body.length()>10000)return;
            Intent i=new Intent(Intent.ACTION_SEND);i.setType("text/plain");i.putExtra(Intent.EXTRA_SUBJECT,title);i.putExtra(Intent.EXTRA_TEXT,body);startActivity(Intent.createChooser(i,"Share LifeLedger deadlines"));
        }});}

        @JavascriptInterface public boolean appLockEnabled(){return lockEnabled();}
        @JavascriptInterface public void setAppLock(boolean value){runOnUiThread(new Runnable(){public void run(){if(value){authenticate(true);}else{getSharedPreferences("privacy",MODE_PRIVATE).edit().putBoolean("lock",false).apply();getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE);web.evaluateJavascript("render()",null);}}});}
        @JavascriptInterface public void syncReminderPrefs(int hour,int days){getSharedPreferences("reminders",MODE_PRIVATE).edit().putInt("hour",Math.max(0,Math.min(23,hour))).putInt("days",Math.max(0,Math.min(30,days))).apply();}
        @JavascriptInterface public void exportFile(String name,String mime,String content){runOnUiThread(new Runnable(){public void run(){if(content.length()>5000000||!name.matches("[A-Za-z0-9_.-]+")||!mime.matches("text/(calendar|plain|csv)|application/json"))return;pendingExport=content;Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.setType(mime);i.addCategory(Intent.CATEGORY_OPENABLE);i.putExtra(Intent.EXTRA_TITLE,name);startActivityForResult(i,11);}});}
        @JavascriptInterface public void importFinanceFile(boolean csv){runOnUiThread(()->{
            try{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType(csv?"text/*":"application/*");startActivityForResult(i,csv?41:42);}
            catch(Exception e){Toast.makeText(MainActivity.this,"No file picker available",Toast.LENGTH_LONG).show();}
        });}
        @JavascriptInterface public void pickReceipt(){runOnUiThread(new Runnable(){public void run(){try{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.setType("image/*");i.addCategory(Intent.CATEGORY_OPENABLE);startActivityForResult(i,14);}catch(Exception ignored){}}});}

        @JavascriptInterface public void syncReminders(String json) {
            if(json.length()>1500000)return;
            try { JSONArray a=new JSONArray(json); if(a.length()>5000)return;
                getSharedPreferences("reminders",MODE_PRIVATE).edit().putString("items",json).apply();
                runOnUiThread(new Runnable(){ public void run(){ReminderReceiver.schedule(MainActivity.this);LifeLedgerWidget.refresh(MainActivity.this);}});
            } catch(Exception ignored){}
        }
        @JavascriptInterface public void celebrateVibration(boolean levelUp) {
            runOnUiThread(new Runnable(){public void run(){
                try {
                    android.os.Vibrator vibrator=(android.os.Vibrator)getSystemService(VIBRATOR_SERVICE);
                    if(vibrator==null||!vibrator.hasVibrator()||!hasWindowFocus())return;
                    if(levelUp)vibrator.vibrate(android.os.VibrationEffect.createWaveform(new long[]{0,65,45,100},new int[]{0,100,0,170},-1));
                    else vibrator.vibrate(android.os.VibrationEffect.createOneShot(32,90));
                }catch(Exception ignored){}
            }});
        }
        @JavascriptInterface public void syncWidget(String json) {
            if(json.length()>1000000)return;
            try{JSONObject obj=new JSONObject(json); JSONArray events=obj.optJSONArray("events"); if(events==null||events.length()>15000)return;
                getSharedPreferences("reminders",MODE_PRIVATE).edit().putString("widget",json).apply();
                runOnUiThread(new Runnable(){public void run(){LifeLedgerWidget.refresh(MainActivity.this);}});
            }catch(Exception ignored){}
        }
        @JavascriptInterface public void pinWidget(){runOnUiThread(new Runnable(){public void run(){
            android.appwidget.AppWidgetManager manager=android.appwidget.AppWidgetManager.getInstance(MainActivity.this);
            if(manager.isRequestPinAppWidgetSupported()){
                boolean sent=manager.requestPinAppWidget(new android.content.ComponentName(MainActivity.this,LifeLedgerWidget.class),null,null);
                if(!sent)Toast.makeText(MainActivity.this,"Use your launcher’s Widgets menu",Toast.LENGTH_LONG).show();
            }else Toast.makeText(MainActivity.this,"Long-press your home screen and choose Widgets",Toast.LENGTH_LONG).show();
        }});}
        @JavascriptInterface public void requestNotifications(){runOnUiThread(new Runnable(){ public void run(){
            if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)
                requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},7);
            else {ReminderReceiver.schedule(MainActivity.this);Toast.makeText(MainActivity.this,"Device reminders enabled",Toast.LENGTH_SHORT).show();}
        }}); }
        @JavascriptInterface public void exportBackup(String json){runOnUiThread(new Runnable(){ public void run(){
            if(json.length()>5000000){Toast.makeText(MainActivity.this,"Backup is too large",Toast.LENGTH_SHORT).show();return;}
            pendingExport=json;Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.setType("application/json");i.addCategory(Intent.CATEGORY_OPENABLE);i.putExtra(Intent.EXTRA_TITLE,"lifeledger-backup.json");startActivityForResult(i,11);
        }}); }
        @JavascriptInterface public void pickBackground(){runOnUiThread(new Runnable(){public void run(){
            try{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.setType("image/*");i.addCategory(Intent.CATEGORY_OPENABLE);startActivityForResult(i,13);}catch(Exception e){Toast.makeText(MainActivity.this,"No image picker available",Toast.LENGTH_SHORT).show();}
        }});}
        @JavascriptInterface public void importBackup(){runOnUiThread(new Runnable(){ public void run(){Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.setType("application/json");i.addCategory(Intent.CATEGORY_OPENABLE);startActivityForResult(i,12);}}); }
    }
    @Override protected void onActivityResult(int req,int result,Intent data){
        super.onActivityResult(req,result,data);
        if(req==51||req==52){
            if(result!=RESULT_OK){scanning4=false;try{scanFile4().delete();}catch(Exception ignored){}return;}
            try{android.net.Uri uri=req==52?androidx.core.content.FileProvider.getUriForFile(this,getPackageName()+".scanner",scanFile4()):(data==null?null:data.getData());
                if(uri==null)throw new IOException();DocumentScan.run(this,uri,(text,photo,error)->scanResult4(text,photo,error));}
            catch(Exception e){scanResult4("","","Could not read selected image.");}return;
        }
        if(req==21){finishAuth(result==RESULT_OK);return;} if(result!=RESULT_OK||data==null||data.getData()==null){pendingExport=null;if(req==14&&web!=null)web.evaluateJavascript("window.cancelLifeLedgerPhoto5?.()",null);return;}
        try{
            if(req==11&&pendingExport!=null){try(OutputStream out=getContentResolver().openOutputStream(data.getData())){if(out==null)throw new IOException();out.write(pendingExport.getBytes(StandardCharsets.UTF_8));}pendingExport=null;Toast.makeText(this,"File saved",Toast.LENGTH_SHORT).show();}
            if(req==13||req==14){String mime=getContentResolver().getType(data.getData());
                if(mime==null||!mime.matches("image/(jpeg|jpg|png|webp|gif|bmp|avif|heic|heif)"))throw new IOException("Unsupported image");
                ByteArrayOutputStream buf=new ByteArrayOutputStream();try(InputStream in=getContentResolver().openInputStream(data.getData())){if(in==null)throw new IOException();byte[] block=new byte[8192];int n;while((n=in.read(block))!=-1){if(buf.size()+n>10000000)throw new IOException("Image too large");buf.write(block,0,n);}}
                byte[] raw=buf.toByteArray();android.graphics.BitmapFactory.Options opt=new android.graphics.BitmapFactory.Options();opt.inJustDecodeBounds=true;android.graphics.BitmapFactory.decodeByteArray(raw,0,raw.length,opt);
                if(opt.outWidth<=0||opt.outHeight<=0||(long)opt.outWidth*opt.outHeight>50000000)throw new IOException("Image not supported or too large");
                opt.inJustDecodeBounds=false;opt.inSampleSize=1;while(Math.max(opt.outWidth,opt.outHeight)/opt.inSampleSize>(req==14?1000:1600))opt.inSampleSize*=2;
                android.graphics.Bitmap bm=android.graphics.BitmapFactory.decodeByteArray(raw,0,raw.length,opt);if(bm==null)throw new IOException("Image could not be decoded");
                ByteArrayOutputStream jpg=new ByteArrayOutputStream();bm.compress(android.graphics.Bitmap.CompressFormat.JPEG,req==14?65:78,jpg);bm.recycle();
                String url="data:image/jpeg;base64,"+android.util.Base64.encodeToString(jpg.toByteArray(),android.util.Base64.NO_WRAP);web.evaluateJavascript((req==14?"window.receiveLifeLedgerReceipt(":"window.receiveLifeLedgerBackground(")+JSONObject.quote(url)+")",null);
            }
            if(req==41||req==42){ByteArrayOutputStream bytes=new ByteArrayOutputStream();try(InputStream in=getContentResolver().openInputStream(data.getData())){if(in==null)throw new IOException();byte[] buf=new byte[8192];int n;while((n=in.read(buf))!=-1){if(bytes.size()+n>2000000)throw new IOException("File too large");bytes.write(buf,0,n);}}String raw=new String(bytes.toByteArray(),StandardCharsets.UTF_8);web.evaluateJavascript("if(window.receiveLifeLedgerFinanceFile)window.receiveLifeLedgerFinanceFile("+JSONObject.quote(raw)+","+(req==41)+")",null);}
            if(req==12){ByteArrayOutputStream bytes=new ByteArrayOutputStream();try(InputStream in=getContentResolver().openInputStream(data.getData())){if(in==null)throw new IOException();byte[] buf=new byte[8192];int n;while((n=in.read(buf))!=-1){if(bytes.size()+n>5000000)throw new IOException("Backup too large");bytes.write(buf,0,n);}}String json=new String(bytes.toByteArray(),StandardCharsets.UTF_8);web.evaluateJavascript("window.restoreLifeLedgerBackup("+JSONObject.quote(json)+")",null);}
        }catch(Exception e){Toast.makeText(this,"Could not access file",Toast.LENGTH_LONG).show();pendingExport=null;if(req==14&&web!=null)web.evaluateJavascript("window.cancelLifeLedgerPhoto5?.()",null);}
    }
    @Override public void onRequestPermissionsResult(int req,String[] permissions,int[] results){super.onRequestPermissionsResult(req,permissions,results);if(req==61){if(results.length>0&&results[0]==PackageManager.PERMISSION_GRANTED)startVoice4();else voiceResult4("","Microphone permission was not granted.");return;}if(req==7&&results.length>0&&results[0]==PackageManager.PERMISSION_GRANTED)ReminderReceiver.schedule(this);if(req==31){if(results.length>0&&results[0]==PackageManager.PERMISSION_GRANTED)queryCalendar();else calendarFailure("Calendar permission was declined. You can still create and export deadlines.");}}
}
