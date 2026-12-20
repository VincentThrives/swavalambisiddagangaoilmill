package com.vincent.oilmill.service;

import com.vincent.oilmill.model.ShopOptions;
import com.vincent.oilmill.repo.ShopOptionsRepository;
import com.vincent.oilmill.web.ApiException;
import com.vincent.oilmill.web.dto.ReviewDtos.Options;
import com.vincent.oilmill.web.dto.ReviewDtos.OptionsChange;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

/** The super admin's switches. The review switches start off, the assistant starts on. */
@Service
public class ShopOptionsService {
    private final ShopOptionsRepository repo;
    private final ReviewMessenger messenger;

    public ShopOptionsService(ShopOptionsRepository repo, ReviewMessenger messenger) {
        this.repo = repo;
        this.messenger = messenger;
    }

    public ShopOptions get() {
        return repo.findById(ShopOptions.ONLY).orElseGet(ShopOptions::new);
    }

    public Options view() {
        ShopOptions o = get();
        return new Options(o.reviewPhotos, o.reviewWhatsapp, o.reviewSms, messenger.whatsappReady(), messenger.smsReady(), o.assistant);
    }

    /** Changes only the switches that are sent. A channel cannot be turned on before its account details are set up. */
    public Options change(OptionsChange c) {
        if (Boolean.TRUE.equals(c.reviewWhatsapp()) && !messenger.whatsappReady()) throw notReady("WhatsApp");
        if (Boolean.TRUE.equals(c.reviewSms()) && !messenger.smsReady()) throw notReady("SMS");
        ShopOptions o = get();
        if (c.reviewPhotos() != null) o.reviewPhotos = c.reviewPhotos();
        if (c.reviewWhatsapp() != null) o.reviewWhatsapp = c.reviewWhatsapp();
        if (c.reviewSms() != null) o.reviewSms = c.reviewSms();
        if (c.assistant() != null) o.assistant = c.assistant();
        repo.save(o);
        return view();
    }

    private static ApiException notReady(String channel) {
        return new ApiException(HttpStatus.CONFLICT, channel + " is not set up yet. Add its account details on the server first.");
    }
}
