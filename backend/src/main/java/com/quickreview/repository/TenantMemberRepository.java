package com.quickreview.repository;

import com.quickreview.entity.TenantMember;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface TenantMemberRepository extends JpaRepository<TenantMember, UUID> {
    Optional<TenantMember> findFirstByUserIdOrderByCreatedAtAsc(UUID userId);
}
