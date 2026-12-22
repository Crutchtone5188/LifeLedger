package com.lifeledger.app;

import android.content.Context;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.AtomicFile;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.Arrays;
import java.util.Comparator;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Device-bound encrypted recovery copies, distinct from portable passphrase backups. */
final class SnapshotStore {
    private static final String ALIAS="LifeLedgerSnapshot5";
    private static final int MAX=5000000, KEEP=6;
    private static final byte[] AAD="LifeLedger snapshot 5".getBytes(StandardCharsets.UTF_8);
    private static File dir(Context c)throws IOException {File d=new File(c.getFilesDir(),"recovery5");if(!d.isDirectory()&&!d.mkdirs())throw new IOException();return d;}
    private static SecretKey key()throws Exception {
        KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);
        if(ks.containsAlias(ALIAS)){java.security.Key k=ks.getKey(ALIAS,null);if(k instanceof SecretKey)return(SecretKey)k;throw new IOException();}
        KeyGenerator gen=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");
        gen.init(new KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256).setRandomizedEncryptionRequired(true).build());return gen.generateKey();
    }
    private static File[] files(Context c)throws IOException {File[] fs=dir(c).listFiles((d,n)->n.matches("(hour|manual)-[0-9]{1,16}\\.enc"));if(fs==null)return new File[0];Arrays.sort(fs,Comparator.comparingLong(File::lastModified).reversed());return fs;}
    static synchronized boolean save(Context c,String raw,boolean manual){
        if(raw==null||raw.length()>MAX)return false;byte[] data=raw.getBytes(StandardCharsets.UTF_8);if(data.length>MAX)return false;
        try {
            if(new JSONObject(raw).optInt("schema")!=4)return false;
            long ts=System.currentTimeMillis();String name=(manual?"manual-"+ts:"hour-"+(ts/3600000L))+".enc";
            Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.ENCRYPT_MODE,key());cipher.updateAAD(AAD);byte[] iv=cipher.getIV(),enc=cipher.doFinal(data);
            if(iv.length!=12)return false;AtomicFile f=new AtomicFile(new File(dir(c),name));FileOutputStream out=null;
            try{out=f.startWrite();out.write(new byte[]{'L','L','5',1});out.write(iv);out.write(enc);f.finishWrite(out);out=null;}finally{if(out!=null)f.failWrite(out);}
            File[] fs=files(c);for(int i=KEEP;i<fs.length;i++)new AtomicFile(fs[i]).delete();return true;
        }catch(Exception e){return false;}
        finally{Arrays.fill(data,(byte)0);}
    }
    static synchronized String list(Context c){JSONArray a=new JSONArray();try{for(File f:files(c)){JSONObject o=new JSONObject();o.put("id",f.getName());o.put("time",f.lastModified());o.put("bytes",f.length());o.put("manual",f.getName().startsWith("manual"));a.put(o);}}catch(Exception ignored){}return a.toString();}
    static synchronized String read(Context c,String name){if(name==null||!name.matches("(hour|manual)-[0-9]{1,16}\\.enc"))return "";
        try{File f=new File(dir(c),name);if(!f.isFile()||f.length()>MAX+128||f.length()<32)return "";byte[] raw=new AtomicFile(f).readFully();if(raw[0]!='L'||raw[1]!='L'||raw[2]!='5'||raw[3]!=1)return "";Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.DECRYPT_MODE,key(),new GCMParameterSpec(128,Arrays.copyOfRange(raw,4,16)));cipher.updateAAD(AAD);byte[] clear=cipher.doFinal(Arrays.copyOfRange(raw,16,raw.length));try{return new String(clear,StandardCharsets.UTF_8);}finally{Arrays.fill(clear,(byte)0);}}
        catch(Exception e){return "";}
    }
    static synchronized boolean clear(Context c){try{for(File f:files(c))new AtomicFile(f).delete();return files(c).length==0;}catch(Exception e){return false;}}
}
