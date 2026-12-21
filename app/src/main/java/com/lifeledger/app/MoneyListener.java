package com.lifeledger.app;

import android.app.Notification;
import android.app.NotificationManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.Intent;
import android.os.Build;
import android.provider.Settings;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import java.util.*;
import org.json.*;

/** Opt-in, local transaction suggestions. Never stores a notification's title or message. */
public final class MoneyListener extends NotificationListenerService {
    static final Map<String,String> SOURCES;
    static {
        Map<String,String> m=new LinkedHashMap<>();
        m.put("com.wf.wellsfargomobile","Wells Fargo");
        m.put("com.squareup.cash","Cash App");
        m.put("com.truebill","Rocket Money");
        m.put("com.creditkarma.mobile","Credit Karma");
        m.put("com.konylabs.capitalone","Capital One");
        m.put("com.architecttyndall.mobile","Tyndall");
        m.put("com.paypal.android.p2pmobile","PayPal");
        m.put("com.usaa.mobile.android.usaa","USAA");
        m.put("com.truist.mobile","Truist");
        m.put("com.coinbase.android","Coinbase");
        m.put("com.onedebit.chime","Chime");
        SOURCES=Collections.unmodifiableMap(m);
    }
    static SharedPreferences prefs(Context c){return c.getSharedPreferences("moneyAlerts",Context.MODE_PRIVATE);}
    static boolean granted(Context c){
        ComponentName name=new ComponentName(c,MoneyListener.class);
        if(Build.VERSION.SDK_INT>=27)return c.getSystemService(NotificationManager.class).isNotificationListenerAccessGranted(name);
        String raw=Settings.Secure.getString(c.getContentResolver(),"enabled_notification_listeners");
        if(raw!=null)for(String s:raw.split(":"))if(name.equals(ComponentName.unflattenFromString(s)))return true;
        return false;
    }
    static synchronized JSONArray queue(Context c,String remove){
        JSONArray next=new JSONArray();SharedPreferences p=prefs(c);
        try{JSONArray a=new JSONArray(p.getString("queue","[]"));for(int i=0;i<a.length();i++){
            JSONObject x=a.getJSONObject(i);
            if(p.getBoolean(x.getString("pkg"),false)&&!x.getString("id").equals(remove)&&System.currentTimeMillis()-x.getLong("time")<604800000L)next.put(x);
        }}catch(Exception ignored){}
        p.edit().putString("queue",next.toString()).apply();
        return next;
    }
    static synchronized String state(Context c){
        JSONObject v=new JSONObject();JSONArray sources=new JSONArray();
        try{
            v.put("granted",granted(c));
            for(Map.Entry<String,String> e:SOURCES.entrySet()){
                JSONObject x=new JSONObject();x.put("pkg",e.getKey());x.put("name",e.getValue());
                x.put("enabled",prefs(c).getBoolean(e.getKey(),false));
                boolean installed=false;
                try{c.getPackageManager().getPackageInfo(e.getKey(),0);installed=true;}catch(Exception ignored){}
                x.put("installed",installed);sources.put(x);
            }
            v.put("sources",sources);v.put("queue",queue(c,""));
        }catch(Exception ignored){}
        return v.toString();
    }
    static synchronized void setSource(Context c,String pkg,boolean enabled){
        if(!SOURCES.containsKey(pkg))return;
        prefs(c).edit().putBoolean(pkg,enabled).apply();queue(c,"");
    }
    static synchronized void disableAndClear(Context c){prefs(c).edit().clear().apply();}
    @Override public void onNotificationPosted(StatusBarNotification sn){
        String pkg=sn.getPackageName();if(!SOURCES.containsKey(pkg)||!prefs(this).getBoolean(pkg,false))return;
        try{
            Notification n=sn.getNotification();if(n==null||(n.flags&Notification.FLAG_GROUP_SUMMARY)!=0||n.extras==null)return;
            CharSequence body=n.extras.getCharSequence(Notification.EXTRA_BIG_TEXT);if(body==null)body=n.extras.getCharSequence(Notification.EXTRA_TEXT);
            CharSequence title=n.extras.getCharSequence(Notification.EXTRA_TITLE);
            String msg=(title==null?"":title.toString())+" "+(body==null?"":body);
            String result=AlertParser.parse(msg);if(result==null)return;
            String[] pair=result.split(":");long time=sn.getPostTime(),amount=Long.parseLong(pair[1]);
            synchronized(MoneyListener.class){
                SharedPreferences p=prefs(this);if(!p.getBoolean(pkg,false))return;
                // Suppress repeat delivery of the same Android notification, including updates within five minutes.
                String key=pkg+"|"+sn.getId()+"|"+result;
                JSONArray seen=new JSONArray(p.getString("seen","[]")),fresh=new JSONArray();
                for(int j=0;j<seen.length();j++){
                    JSONObject row=seen.optJSONObject(j);if(row==null)continue;
                    long age=time-row.optLong("time",0);
                    if(key.equals(row.optString("key"))&&Math.abs(age)<300000L)return;
                    if(age<604800000L)fresh.put(row);
                }
                JSONArray a=queue(this,"");if(a.length()>=100)return;
                JSONObject row=new JSONObject();row.put("id",UUID.randomUUID().toString());row.put("pkg",pkg);row.put("time",time);row.put("amount",amount);row.put("type",pair[0]);a.put(row);
                JSONObject marker=new JSONObject();marker.put("key",key);marker.put("time",time);fresh.put(marker);while(fresh.length()>200)fresh.remove(0);
                p.edit().putString("queue",a.toString()).putString("seen",fresh.toString()).apply();
            }
        }catch(Exception ignored){}
    }
}
