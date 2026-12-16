package com.backend.backend.support;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;

public interface SupportMessageRepository extends JpaRepository<SupportMessage, Long> {
    record Unread(Long userId, Long count) {}

    List<SupportMessage> findByUserIdOrderById(Long userId);

    /** The last message of every conversation, the newest first */
    @Query("""
        select m from SupportMessage m
        where m.id in (select max(l.id) from SupportMessage l group by l.userId)
        order by m.id desc""")
    List<SupportMessage> findLatest();

    /** Messages that the team has not read yet */
    @Query("""
        select m.userId as userId, count(m) as count from SupportMessage m
        where m.fromTeam = false and m.readAt is null group by m.userId""")
    List<Unread> countUnread();

    @Modifying
    @Query("update SupportMessage m set m.readAt = :now where m.userId = :userId and m.fromTeam = :fromTeam and m.readAt is null")
    void markRead(Long userId, boolean fromTeam, Instant now);
}
