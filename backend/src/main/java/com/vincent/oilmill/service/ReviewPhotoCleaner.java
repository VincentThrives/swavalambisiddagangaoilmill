package com.vincent.oilmill.service;

import com.vincent.oilmill.web.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.MemoryCacheImageInputStream;
import javax.imageio.stream.MemoryCacheImageOutputStream;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Base64;

/**
 * Turns an uploaded photo into a fresh JPEG made only from its pixels. Anything else in the file
 * (the GPS location phones add, or content hidden in it) is dropped, and non-photos are refused.
 */
@Component
public class ReviewPhotoCleaner {
    /** The website shrinks photos to 1280px first; this only stops oversized ones sent another way. */
    private static final int MAX_SIDE = 1600;

    public byte[] clean(String base64) {
        ImageReader reader = ImageIO.getImageReadersByFormatName("jpeg").next();
        try {
            byte[] raw = Base64.getDecoder().decode(base64.substring(base64.indexOf(',') + 1));
            reader.setInput(new MemoryCacheImageInputStream(new ByteArrayInputStream(raw)), true, true);
            // Size comes from the header, before any memory is used for the pixels.
            if (reader.getWidth(0) > MAX_SIDE || reader.getHeight(0) > MAX_SIDE) throw bad();
            return jpeg(reader.read(0));
        } catch (IOException | RuntimeException e) {
            throw bad();
        } finally {
            reader.dispose();
        }
    }

    private static byte[] jpeg(BufferedImage img) throws IOException {
        ImageWriter writer = ImageIO.getImageWritersByFormatName("jpeg").next();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (MemoryCacheImageOutputStream stream = new MemoryCacheImageOutputStream(out)) {
            ImageWriteParam p = writer.getDefaultWriteParam();
            p.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            p.setCompressionQuality(0.82f);
            writer.setOutput(stream);
            writer.write(null, new IIOImage(img, null, null), p);
        } finally {
            writer.dispose();
        }
        return out.toByteArray();
    }

    private static ApiException bad() {
        return new ApiException(HttpStatus.BAD_REQUEST, "This photo could not be used. Please choose another one.");
    }
}
