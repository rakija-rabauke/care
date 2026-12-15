package com.backend.backend.person;

import org.locationtech.jts.geom.Point;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class PersonService {
    private final CaredPersonRepository persons;
    private final CaregiverRepository caregivers;
    private final Geocoder geocoder;
    private final TransactionTemplate transaction;

    PersonService(CaredPersonRepository persons, CaregiverRepository caregivers, Geocoder geocoder, TransactionTemplate transaction) {
        this.persons = persons;
        this.caregivers = caregivers;
        this.geocoder = geocoder;
        this.transaction = transaction;
    }

    public List<CaredPersonDto> findMine(Long userId) {
        return persons.findByCaregiver(userId);
    }

    public CaredPersonDto create(Long userId, PersonController.CreatePersonDto in) {
        // before the transaction, so that no database connection waits for the geocoder
        Point area = geocoder.findArea(in.address()).orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST));
        return transaction.execute(status -> {
            CaredPerson p = persons.save(new CaredPerson(in.name().strip(), in.address().strip(), in.district().strip(), area));
            caregivers.save(new Caregiver(p.getId(), userId, in.relation()));
            return new CaredPersonDto(p.getId(), p.getName(), in.relation(), p.getAddress(), p.getDistrict());
        });
    }
}
