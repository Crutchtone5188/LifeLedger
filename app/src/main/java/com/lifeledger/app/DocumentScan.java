package com.lifeledger.app;
import android.content.Context;
import android.graphics.*;
import android.net.Uri;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;
import java.io.*;

final class DocumentScan {
    interface Result { void finish(String text,String photo,String error); }
    static void run(Context context,Uri uri,Result callback){
        new Thread(()->{
            Bitmap bm=null;
            try{
                ByteArrayOutputStream bytes=new ByteArrayOutputStream();
                try(InputStream in=context.getContentResolver().openInputStream(uri)){
                    if(in==null)throw new IOException();
                    byte[] buf=new byte[8192];int n;
                    while((n=in.read(buf))!=-1){if(bytes.size()+n>15000000)throw new IOException("Image too large");bytes.write(buf,0,n);}
                }
                byte[] raw=bytes.toByteArray();BitmapFactory.Options o=new BitmapFactory.Options();o.inJustDecodeBounds=true;BitmapFactory.decodeByteArray(raw,0,raw.length,o);
                if(o.outWidth<=0||o.outHeight<=0||(long)o.outWidth*o.outHeight>60000000L)throw new IOException("Unsupported image");
                if(android.os.Build.VERSION.SDK_INT>=28){
                    bm=ImageDecoder.decodeBitmap(ImageDecoder.createSource(java.nio.ByteBuffer.wrap(raw)),(decoder,info,source)->{
                        decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                        int w=info.getSize().getWidth(),h=info.getSize().getHeight();float scale=Math.min(1f,2000f/Math.max(w,h));
                        decoder.setTargetSize(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)));
                    });
                }else{
                    o.inJustDecodeBounds=false;o.inSampleSize=1;while(Math.max(o.outWidth,o.outHeight)/o.inSampleSize>2000)o.inSampleSize*=2;
                    bm=BitmapFactory.decodeByteArray(raw,0,raw.length,o);
                }
                if(bm==null)throw new IOException();
                final Bitmap image=bm;final TextRecognizer recognizer=TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
                recognizer.process(InputImage.fromBitmap(image,0)).addOnSuccessListener(text->{
                    try{
                        String result=text.getText();if(result.length()>3000)result=result.substring(0,3000);
                        float scale=Math.min(1f,850f/Math.max(image.getWidth(),image.getHeight()));
                        Bitmap small=Bitmap.createScaledBitmap(image,Math.max(1,Math.round(image.getWidth()*scale)),Math.max(1,Math.round(image.getHeight()*scale)),true);
                        ByteArrayOutputStream jpg=new ByteArrayOutputStream();small.compress(Bitmap.CompressFormat.JPEG,62,jpg);if(small!=image)small.recycle();
                        String photo="data:image/jpeg;base64,"+android.util.Base64.encodeToString(jpg.toByteArray(),android.util.Base64.NO_WRAP);
                        callback.finish(result,photo.length()<=500000?photo:"","");
                    }catch(Exception e){callback.finish("","","Could not prepare scanned document.");}
                }).addOnFailureListener(e->callback.finish("","","Text recognition could not read this image. Try a clearer photo.")).addOnCompleteListener(t->{recognizer.close();image.recycle();});
            }catch(Exception e){if(bm!=null)bm.recycle();callback.finish("","","Could not open the image. Try a smaller photo.");}
        }).start();
    }
}
