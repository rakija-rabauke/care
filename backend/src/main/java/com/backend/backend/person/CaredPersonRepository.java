package com.backend.backend.person;

import com.backend.backend.user.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface CaredPersonRepository extends JpaRepository<CaredPerson, Long> {
    @Query("""
        select new com.backend.backend.person.CaredPersonDto(p.id, p.name, c.relation, p.address, p.district, u.email)
        from Caregiver c join CaredPerson p on p.id = c.caredPersonId
            left join AppUser u on u.id = p.userId
        where c.userId = :userId
        order by p.id""")
    List<CaredPersonDto> findByCaregiver(Long userId);

    @Query("select p from Caregiver c join CaredPerson p on p.id = c.caredPersonId where c.userId = :userId")
    List<CaredPerson> findEntitiesByCaregiver(Long userId);

    boolean existsByUserId(Long userId);

    /** Caregiver of the person this account belongs to */
    @Query("""
        select u from CaredPerson p join Caregiver c on c.caredPersonId = p.id join AppUser u on u.id = c.userId
        where p.userId = :userId
        order by u.id limit 1""")
    Optional<AppUser> findCaregiverOf(Long userId);

    @Modifying(flushAutomatically = true)
    @Query(nativeQuery = true, value = """
        delete from cared_person p
        where exists (select 1 from caregiver c where c.cared_person_id = p.id and c.user_id = :userId)
            and not exists (select 1 from caregiver c where c.cared_person_id = p.id and c.user_id <> :userId)""")
    void deleteWithoutOtherCaregiver(Long userId);

    /** The family keeps the person when only the own account of the person is deleted */
    @Modifying(flushAutomatically = true)
    @Query("update CaredPerson p set p.userId = null where p.userId = :userId")
    void disconnect(Long userId);
}
