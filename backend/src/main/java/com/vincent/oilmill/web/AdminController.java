package com.vincent.oilmill.web;

import com.vincent.oilmill.model.CustomerOrder;
import com.vincent.oilmill.model.Enquiry;
import com.vincent.oilmill.model.Product;
import com.vincent.oilmill.model.Variant;
import com.vincent.oilmill.repo.EnquiryRepository;
import com.vincent.oilmill.repo.OrderRepository;
import com.vincent.oilmill.repo.ProductRepository;
import com.vincent.oilmill.service.StaffService;
import com.vincent.oilmill.web.dto.StaffDtos;
import com.vincent.oilmill.service.OrderService;
import com.vincent.oilmill.service.ReviewRequests;
import com.vincent.oilmill.service.ReviewService;
import com.vincent.oilmill.web.dto.LoginRequest;
import com.vincent.oilmill.web.dto.ProductUpdate;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    private final StaffService staff;
    private final OrderRepository orders;
    private final ProductRepository products;
    private final EnquiryRepository enquiries;
    private final OrderService orderService;
    private final ReviewService reviews;
    private final ReviewRequests reviewRequests;

    public AdminController(StaffService staff, OrderRepository orders, ProductRepository products,
                           EnquiryRepository enquiries, OrderService orderService, ReviewService reviews,
                           ReviewRequests reviewRequests) {
        this.staff = staff;
        this.orders = orders;
        this.products = products;
        this.enquiries = enquiries;
        this.orderService = orderService;
        this.reviews = reviews;
        this.reviewRequests = reviewRequests;
    }

    /** Admin accounts are created by the super admin; the first one comes from ADMIN_USERNAME / ADMIN_PASSWORD. */
    @PostMapping("/login")
    public StaffDtos.StaffSession login(@Valid @RequestBody LoginRequest req) {
        return staff.adminLogin(req.username(), req.password());
    }

    @GetMapping("/stats")
    public Map<String, Object> stats() {
        List<CustomerOrder> everything = orders.findAll();
        // Only paid orders count as sales; unpaid checkouts are reported separately.
        List<CustomerOrder> all = everything.stream()
                .filter(o -> o.paymentStatus == CustomerOrder.PaymentStatus.PAID).toList();
        long unpaid = everything.stream()
                .filter(o -> o.paymentStatus != CustomerOrder.PaymentStatus.PAID
                        && o.status != CustomerOrder.Status.CANCELLED).count();
        LocalDate today = LocalDate.now(IST);
        long todayCount = all.stream()
                .filter(o -> o.createdAt.atZone(IST).toLocalDate().equals(today)).count();
        long pending = all.stream().filter(o -> o.status != CustomerOrder.Status.DELIVERED
                && o.status != CustomerOrder.Status.CANCELLED).count();
        long revenue = all.stream().filter(o -> o.status != CustomerOrder.Status.CANCELLED)
                .mapToLong(o -> o.total).sum();
        double litres = all.stream().filter(o -> o.status != CustomerOrder.Status.CANCELLED)
                .flatMap(o -> o.items.stream())
                .mapToDouble(i -> parseLitres(i.size) * i.qty).sum();
        Map<String, Integer> byProduct = new TreeMap<>();
        all.stream().filter(o -> o.status != CustomerOrder.Status.CANCELLED)
                .flatMap(o -> o.items.stream())
                .forEach(i -> byProduct.merge(i.productName, i.lineTotal, Integer::sum));
        long openEnquiries = enquiries.findAll().stream().filter(e -> !e.handled).count();

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("totalOrders", all.size());
        m.put("todayOrders", todayCount);
        m.put("pendingOrders", pending);
        m.put("revenue", revenue);
        m.put("litresSold", litres);
        m.put("revenueByProduct", byProduct);
        m.put("openEnquiries", openEnquiries);
        m.put("unpaidOrders", unpaid);
        m.put("pendingReviews", reviews.waiting());
        return m;
    }

    @GetMapping("/orders")
    public List<CustomerOrder> orders() {
        return orders.findAllByOrderByCreatedAtDesc();
    }

    @PatchMapping("/orders/{orderNo}/status")
    public CustomerOrder status(@PathVariable String orderNo, @RequestBody Map<String, String> body) {
        CustomerOrder.Status s;
        try {
            s = CustomerOrder.Status.valueOf(body.getOrDefault("status", ""));
        } catch (IllegalArgumentException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Unknown status");
        }
        CustomerOrder o = orderService.updateStatus(orderNo, s);
        if (s == CustomerOrder.Status.DELIVERED) reviewRequests.delivered(o);
        return o;
    }

    @GetMapping("/products")
    public List<Product> products() {
        return products.findAllByOrderBySortOrderAsc();
    }

    @PutMapping("/products/{id}")
    public Product update(@PathVariable Long id, @RequestBody ProductUpdate u) {
        Product p = products.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found"));
        if (u.name() != null && !u.name().isBlank()) p.name = u.name().trim();
        if (u.nameKn() != null) p.nameKn = u.nameKn();
        if (u.tagline() != null) p.tagline = u.tagline();
        if (u.description() != null) p.description = u.description();
        if (u.bestFor() != null) p.bestFor = u.bestFor();
        if (u.imageUrl() != null) {
            // A new main photo also replaces it on every size that was showing the old one,
            // otherwise the size's own photo would keep winning and the change would never appear.
            String old = p.imageUrl;
            String now = u.imageUrl().isBlank() ? null : u.imageUrl().trim();
            p.imageUrl = now;
            for (Variant v : p.variants) {
                if (v.imageUrl == null || v.imageUrl.equals(old)) v.imageUrl = now;
            }
        }
        if (u.badge() != null) p.badge = u.badge().isBlank() ? null : u.badge();
        if (u.active() != null) p.active = u.active();
        if (u.sortOrder() != null) p.sortOrder = u.sortOrder();
        if (u.variants() != null) {
            for (ProductUpdate.VariantUpdate vu : u.variants()) {
                Variant v = p.variants.stream().filter(x -> x.id.equals(vu.id())).findFirst()
                        .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Unknown size"));
                if (vu.price() != null) {
                    if (vu.price() <= 0) throw new ApiException(HttpStatus.BAD_REQUEST, "Price must be above zero");
                    v.price = vu.price();
                }
                if (vu.mrp() != null) v.mrp = vu.mrp();
                if (vu.inStock() != null) v.inStock = vu.inStock();
                if (vu.imageUrl() != null) v.imageUrl = vu.imageUrl().isBlank() ? null : vu.imageUrl().trim();
            }
        }
        return products.save(p);
    }

    @GetMapping("/enquiries")
    public List<Enquiry> enquiries() {
        return enquiries.findAllByOrderByCreatedAtDesc();
    }

    @PatchMapping("/enquiries/{id}")
    public Enquiry markHandled(@PathVariable Long id, @RequestBody Map<String, Boolean> body) {
        Enquiry e = enquiries.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Not found"));
        e.handled = Boolean.TRUE.equals(body.get("handled"));
        return enquiries.save(e);
    }

    private static double parseLitres(String size) {
        try {
            return Double.parseDouble(size.replaceAll("[^0-9.]", ""));
        } catch (Exception e) {
            return 0;
        }
    }
}
