import com.lifeledger.app.AlertParser;
public class AlertParserTest{
 static void expect(String in,String expected){String actual=AlertParser.parse(in);if(!java.util.Objects.equals(actual,expected))throw new AssertionError(in+" => "+actual);}
 public static void main(String[] args){
 expect("Card purchase $12.35","Expense:1235");
 expect("Direct deposit of $1,250.00 received","Income:125000");
 expect("You received $20.00","Income:2000");
 expect("Payment received $77.50","Income:7750");
 expect("Refund of $4.99","Refund:499");
 expect("You sent $25.00","Transfer:2500");
 expect("Verification code 123456 for purchase $3.00",null);
 expect("Declined purchase $12.34",null);
 expect("Pending payment of $8.00",null);
 expect("Purchase $3.00 balance $15.00",null);
 expect("Account balance $500",null);
 expect("Your purchase was $3.5",null);
 expect("Credit payment due soon $10.00",null);
 expect("Crypto purchase $25.00",null);
 System.out.println("PASS 14 parser cases");
 }
}
