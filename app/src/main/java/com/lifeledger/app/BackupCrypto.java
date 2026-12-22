package com.lifeledger.app;

import android.util.Base64;
import org.json.JSONObject;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import javax.crypto.Cipher;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;

/** Passphrase-based authenticated encryption; no key or password persistence. */
final class BackupCrypto {
    private static final int ROUNDS=600000;
    private static final byte[] AAD="LifeLedger Backup 4".getBytes(StandardCharsets.UTF_8);
    private static String b64(byte[] v){return Base64.encodeToString(v,Base64.NO_WRAP);}
    private static byte[] decode(String v){return Base64.decode(v,Base64.NO_WRAP);}
    static String process(String raw,String password,boolean decrypt){
        JSONObject out=new JSONObject();
        try{
            if(raw==null||password==null||password.length()<8||password.length()>256||raw.length()>5000000)throw new IllegalArgumentException();
            byte[] salt=new byte[16],iv=new byte[12],input;
            if(decrypt){
                JSONObject box=new JSONObject(raw);
                if(!"lifeledger-encrypted-v1".equals(box.getString("format"))||box.getInt("iterations")!=ROUNDS)throw new IllegalArgumentException();
                salt=decode(box.getString("salt"));iv=decode(box.getString("iv"));input=decode(box.getString("ciphertext"));
                if(salt.length!=16||iv.length!=12||input.length>3500016)throw new IllegalArgumentException();
            }else{
                SecureRandom random=new SecureRandom();random.nextBytes(salt);random.nextBytes(iv);input=raw.getBytes(StandardCharsets.UTF_8);
                if(input.length>3500000)throw new IllegalArgumentException();
            }
            PBEKeySpec spec=new PBEKeySpec(password.toCharArray(),salt,ROUNDS,256);
            byte[] key;
            try{key=SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();}finally{spec.clearPassword();}
            Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
            try{
                cipher.init(decrypt?Cipher.DECRYPT_MODE:Cipher.ENCRYPT_MODE,new SecretKeySpec(key,"AES"),new GCMParameterSpec(128,iv));
                cipher.updateAAD(AAD);byte[] result=cipher.doFinal(input);
                String value;
                if(decrypt)value=new String(result,StandardCharsets.UTF_8);
                else {JSONObject box=new JSONObject();box.put("format","lifeledger-encrypted-v1");box.put("iterations",ROUNDS);box.put("salt",b64(salt));box.put("iv",b64(iv));box.put("ciphertext",b64(result));value=box.toString();}
                out.put("ok",true);out.put("data",value);
            }finally{java.util.Arrays.fill(key,(byte)0);}
        }catch(Exception e){try{out.put("ok",false);out.put("error",decrypt?"Incorrect passphrase or damaged backup.":"Could not encrypt backup. Check passphrase and size.");}catch(Exception ignored){}}
        return out.toString();
    }
}
