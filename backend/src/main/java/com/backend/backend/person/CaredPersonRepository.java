package com.backend.backend.person;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface CaredPersonRepository extends JpaRepository<CaredPerson, Long> {
    @Query("""
        select new com.backend.backend.person.CaredPersonDto(p.id, p.name, c.relation, p.address, p.district)
        from Caregiver c join CaredPerson p on p.id = c.caredPersonId
        where c.userId = :userId
        order by p.id""")
    List<CaredPersonDto> findByCaregiver(Long userId);

    @Query("select p from Caregiver c join CaredPerson p on p.id = c.caredPersonId where c.userId = :userId")
    List<CaredPerson> findEntitiesByCaregiver(Long userId);
}
