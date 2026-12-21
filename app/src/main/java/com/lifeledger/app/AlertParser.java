package com.lifeledger.app;
import java.util.regex.*;
import java.util.Locale;
public final class AlertParser {
    static final Pattern MONEY=Pattern.compile("(?:[$]|\\bUSD\\s*)\\s*((?:[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)(?:[.][0-9]{2})?)(?![0-9]|[.,][0-9])",Pattern.CASE_INSENSITIVE);
    public static String parse(String msg){
        if(msg==null||msg.length()>1600)return null;
        String s=msg.toLowerCase(Locale.US);
        if(s.matches("(?s).*(?:verification|passcode|password|security|login|sign.in|one.time|otp|code|declin|unsuccessful|fail|fraud|revers|cancel|pending|denied|scheduled|upcoming|due soon|will be|offer|earn up to|reward|cash back|request|trade|crypto|bitcoin|market|balance|available|limit|alert threshold|overdraft|insufficient|dispute).*"))return null;
        Matcher m=MONEY.matcher(s);if(!m.find())return null;
        String amount=m.group(1).replace(",","");if(m.find())return null;
        long cents;try{cents=new java.math.BigDecimal(amount).movePointRight(2).longValueExact();}catch(Exception e){return null;}
        if(cents<=0||cents>99999999999L)return null;
        String kind;
        if(s.matches("(?s).*(?:transfer|zelle|sent money|you sent).*"))kind="Transfer";
        else if(s.contains("refund"))kind="Refund";
        else if(s.matches("(?s).*(?:direct deposit|deposited|paycheck|you received|deposit received|payment received|money received).*"))kind="Income";
        else if(s.matches("(?s).*(?:purchase|spent|charged|paid|payment (?:of|to|confirmed|posted|processed|received)|withdrawal|debited|transaction at).*"))kind="Expense";
        else return null;
        return kind+":"+cents;
    }
}
