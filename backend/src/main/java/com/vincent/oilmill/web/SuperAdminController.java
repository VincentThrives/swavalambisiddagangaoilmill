package com.vincent.oilmill.web;

import com.vincent.oilmill.model.StaffUser;
import com.vincent.oilmill.service.StaffService;
import com.vincent.oilmill.web.dto.LoginRequest;
import com.vincent.oilmill.web.dto.StaffDtos.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Hidden super admin. Login is open (rate-limited); everything else needs a SUPER_ADMIN token.
 * The super admin also has every /api/admin/** permission, so it uses the same dashboard.
 */
@RestController
@RequestMapping("/api/superadmin")
public class SuperAdminController {
    private final StaffService staff;

    public SuperAdminController(StaffService staff) {
        this.staff = staff;
    }

    @PostMapping("/login")
    public StaffSession login(@Valid @RequestBody LoginRequest req) {
        return staff.superLogin(req.username(), req.password());
    }

    @GetMapping("/admins")
    public List<StaffUser> admins() {
        return staff.list();
    }

    @PostMapping("/admins")
    @ResponseStatus(HttpStatus.CREATED)
    public StaffUser create(@Valid @RequestBody NewAdmin n) {
        return staff.create(n);
    }

    @PatchMapping("/admins/{id}")
    public StaffUser update(@PathVariable long id, @Valid @RequestBody UpdateAdmin u) {
        return staff.update(id, u);
    }

    @PutMapping("/admins/{id}/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resetPassword(@PathVariable long id, @Valid @RequestBody ResetPassword r) {
        staff.resetPassword(id, r.password());
    }

    @DeleteMapping("/admins/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id) {
        staff.delete(id);
    }
}
