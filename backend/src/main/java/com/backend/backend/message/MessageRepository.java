package com.backend.backend.message;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;

public interface MessageRepository extends JpaRepository<Message, Long> {
    @Query("select m from Message m where m.senderId = :userId or m.recipientId = :userId order by m.sentAt, m.id")
    List<Message> findByUser(Long userId);

    @Query("""
        select m from Message m
        where (m.senderId = :a and m.recipientId = :b) or (m.senderId = :b and m.recipientId = :a)
        order by m.sentAt, m.id""")
    List<Message> findBetween(Long a, Long b);

    @Modifying
    @Query("update Message m set m.readAt = :now where m.senderId = :senderId and m.recipientId = :recipientId and m.readAt is null")
    void markRead(Long senderId, Long recipientId, Instant now);
}
