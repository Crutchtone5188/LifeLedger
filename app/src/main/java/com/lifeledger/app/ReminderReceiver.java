package com.lifeledger.app;
import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.os.Build;
import java.time.LocalDate;
import java.time.ZonedDateTime;
import org.json.*;

public class ReminderReceiver extends BroadcastReceiver {
    private static final String CHANNEL="lifeledger_deadlines";
    static void channel(Context c){
        NotificationManager n=c.getSystemService(NotificationManager.class);
        n.createNotificationChannel(new NotificationChannel(CHANNEL,"Deadline reminders",NotificationManager.IMPORTANCE_DEFAULT));
    }
    static void schedule(Context c){
        AlarmManager alarm=c.getSystemService(AlarmManager.class);
        ZonedDateTime now=ZonedDateTime.now(), next=now.withHour(c.getSharedPreferences("reminders",Context.MODE_PRIVATE).getInt("hour",9)).withMinute(0).withSecond(0).withNano(0);
        if(!next.isAfter(now))next=next.plusDays(1);
        Intent i=new Intent(c,ReminderReceiver.class).setAction("com.lifeledger.app.DAILY");
        PendingIntent p=PendingIntent.getBroadcast(c,101,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next.toInstant().toEpochMilli(),p);
    }
    @Override public void onReceive(Context c,Intent i){
        schedule(c);LifeLedgerWidget.refresh(c);
        if("com.lifeledger.app.SNOOZE".equals(i.getAction())){
            PendingIntent later=PendingIntent.getBroadcast(c,104,new Intent(c,ReminderReceiver.class).setAction("com.lifeledger.app.DAILY"),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
            c.getSystemService(AlarmManager.class).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,System.currentTimeMillis()+3600000,later);
            c.getSystemService(NotificationManager.class).cancel(101);return;
        }
        if(!"com.lifeledger.app.DAILY".equals(i.getAction()))return;
        if(Build.VERSION.SDK_INT>=33&&c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)return;
        try {
            LocalDate today=LocalDate.now(); JSONArray a=new JSONArray(c.getSharedPreferences("reminders",Context.MODE_PRIVATE).getString("items","[]"));
            String first=null;int count=0;for(int j=0;j<a.length();j++){JSONObject item=a.getJSONObject(j);LocalDate date=LocalDate.parse(item.getString("date"));String snooze=item.optString("snooze","");if(!snooze.isEmpty()&&LocalDate.parse(snooze).isAfter(today))continue;int lead=Math.max(0,Math.min(30,item.optInt("lead",c.getSharedPreferences("reminders",Context.MODE_PRIVATE).getInt("days",3))));if(!date.isAfter(today.plusDays(lead))){count++;if(first==null)first=item.optString("id",null);}}
            if(count==0)return;
            channel(c);PendingIntent open=PendingIntent.getActivity(c,102,new Intent(c,MainActivity.class),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
            PendingIntent snooze=PendingIntent.getBroadcast(c,103,new Intent(c,ReminderReceiver.class).setAction("com.lifeledger.app.SNOOZE"),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
            Notification.Builder builder=new Notification.Builder(c,CHANNEL).setSmallIcon(R.drawable.ic_notification).setContentTitle("LifeLedger reminder").setContentText(count+" deadline"+(count==1?"":"s")+" due soon or overdue.").setContentIntent(open).setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true).addAction(new Notification.Action.Builder(null,"Snooze 1 hour",snooze).build());
            if(first!=null){PendingIntent complete=PendingIntent.getActivity(c,105,new Intent(c,MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("objective",first),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);builder.addAction(new Notification.Action.Builder(null,"Review completion",complete).build());}
            Notification note=builder.build();
            c.getSystemService(NotificationManager.class).notify(101,note);
        }catch(Exception ignored){}
    }
}
