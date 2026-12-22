package com.lifeledger.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

public class LifeLedgerWidget extends AppWidgetProvider {
    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for(int id:ids) update(context, manager, id);
    }
    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m,int id,android.os.Bundle opts){update(c,m,id);}
    static void refresh(Context c) {
        AppWidgetManager m=AppWidgetManager.getInstance(c);
        int[] ids=m.getAppWidgetIds(new ComponentName(c,LifeLedgerWidget.class));
        for(int id:ids)update(c,m,id);
        for(int id:m.getAppWidgetIds(new ComponentName(c,CompactWidget.class)))update(c,m,id);
    }
    static void update(Context c,AppWidgetManager m,int id){
        boolean compact=m.getAppWidgetInfo(id)!=null&&m.getAppWidgetInfo(id).provider.getClassName().endsWith("CompactWidget");
        RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.lifeledger_widget);
        int xp=0, daily=0, due=0, assets=0, documents=0, projects=0; String theme="system",style="full";int target=3;
        LocalDate now=LocalDate.now(),next=null;String nextKind="";
        try{
            JSONObject g=new JSONObject(c.getSharedPreferences("reminders",Context.MODE_PRIVATE).getString("widget","{}"));xp=Math.max(0,g.optInt("xp",0));theme=g.optString("theme","system");style=g.optString("style","full");target=Math.max(1,Math.min(10,g.optInt("target",3)));
            JSONObject systems=g.optJSONObject("systems");if(systems!=null){assets=Math.max(0,systems.optInt("assets",0));documents=Math.max(0,systems.optInt("documents",0));projects=Math.max(0,systems.optInt("projects",0));}
            JSONArray events=g.optJSONArray("events");
            if(events!=null)for(int i=0;i<events.length();i++)if(now.toString().equals(events.optString(i)))daily++;
            JSONArray a=new JSONArray(c.getSharedPreferences("reminders",Context.MODE_PRIVATE).getString("items","[]"));
            for(int i=0;i<a.length();i++){JSONObject r=a.getJSONObject(i);LocalDate d;try{d=LocalDate.parse(r.getString("date"));}catch(Exception e){continue;}String snooze=r.optString("snooze","");if(!snooze.isEmpty()){try{if(LocalDate.parse(snooze).isAfter(now))continue;}catch(Exception ignored){}}if(!d.isAfter(now.plusDays(1)))due++;if(next==null||d.isBefore(next)){next=d;nextKind=r.optString("kind","Reminder");}}
        }catch(Exception ignored){}
        int background=R.drawable.widget_bg,accent=0xffb6e6c6,sub=0xffcce4d5;
        switch(theme){
            case "midnight":background=R.drawable.widget_midnight;accent=0xffa7b7ff;sub=0xffdce4ff;break;
            case "ocean":background=R.drawable.widget_ocean;accent=0xff9be6f4;sub=0xffd7eef5;break;
            case "crimson":background=R.drawable.widget_crimson;accent=0xfff1a2ac;sub=0xfffee0e2;break;
            case "cyber":background=R.drawable.widget_cyber;accent=0xffe5f44d;sub=0xffecf3ae;break;
            case "gold":background=R.drawable.widget_gold;accent=0xffe1b75d;sub=0xfff9e6b1;break;
        }
        v.setInt(R.id.widget_root,"setBackgroundResource",background);
        v.setTextColor(R.id.widget_level,accent);
        v.setTextColor(R.id.widget_xp,sub);v.setTextColor(R.id.widget_next,sub);
        if(android.os.Build.VERSION.SDK_INT>=31)v.setColorStateList(R.id.widget_progress,"setProgressTintList",android.content.res.ColorStateList.valueOf(accent));
        v.setTextViewText(R.id.widget_level,"LEVEL "+(1+xp/100));
        v.setTextViewText(R.id.widget_daily,daily+" / "+target+" daily wins");
        v.setProgressBar(R.id.widget_progress,100,xp%100,false);
        v.setTextViewText(R.id.widget_xp,(100-xp%100)+" XP to next level");
        v.setTextViewText(R.id.widget_deadlines,due==0?"No deadlines due soon":due+" deadline"+(due==1?"":"s")+" due soon / overdue");
        v.setTextViewText(R.id.widget_next,next==null?"Tap to open LifeLedger":"Next: "+nextKind+" · "+(next.isBefore(now)?"Overdue":next.equals(now)?"Today":next.equals(now.plusDays(1))?"Tomorrow":next.format(DateTimeFormatter.ofPattern("MMM d",Locale.US))));
        boolean command=!compact&&"command".equals(style);
        if(command){v.setTextViewText(R.id.widget_deadlines,assets+" asset services · "+documents+" expirations");v.setTextViewText(R.id.widget_next,projects+" projects due within 30 days");}
        boolean showProgress=compact||(!"deadlines".equals(style)&&!command),showDeadlines=!compact&&!"progress".equals(style);
        for(int viewId:new int[]{R.id.widget_level,R.id.widget_daily,R.id.widget_progress,R.id.widget_xp})v.setViewVisibility(viewId,showProgress?android.view.View.VISIBLE:android.view.View.GONE);
        for(int viewId:new int[]{R.id.widget_deadlines,R.id.widget_next})v.setViewVisibility(viewId,showDeadlines?android.view.View.VISIBLE:android.view.View.GONE);
        Intent open=new Intent(c,MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent p=PendingIntent.getActivity(c,200,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(R.id.widget_root,p);
        PendingIntent tasks=PendingIntent.getActivity(c,201,new Intent(c,MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("ll4-route",command?"systems6":"records"),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        PendingIntent progress=PendingIntent.getActivity(c,202,new Intent(c,MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("ll4-route","missions"),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(R.id.widget_deadlines,tasks);v.setOnClickPendingIntent(R.id.widget_next,tasks);v.setOnClickPendingIntent(R.id.widget_daily,progress);v.setOnClickPendingIntent(R.id.widget_level,progress);
        m.updateAppWidget(id,v);
    }
}
