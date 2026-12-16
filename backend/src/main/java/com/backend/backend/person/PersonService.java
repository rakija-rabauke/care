package com.backend.backend.person;

import com.backend.backend.user.AccountService;
import com.backend.backend.user.AppUser;
import com.backend.backend.user.Role;
import org.locationtech.jts.geom.Point;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class PersonService {
    private final CaredPersonRepository persons;
    private final CaregiverRepository caregivers;
    private final AccountService accounts;
    private final Geocoder geocoder;
    private final TransactionTemplate transaction;

    PersonService(CaredPersonRepository persons, CaregiverRepository caregivers, AccountService accounts,
                  Geocoder geocoder, TransactionTemplate transaction) {
        this.persons = persons;
        this.caregivers = caregivers;
        this.accounts = accounts;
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
            return new CaredPersonDto(p.getId(), p.getName(), in.relation(), p.getAddress(), p.getDistrict(), null);
        });
    }

    @Transactional
    public void createAccount(Long userId, Long personId, PersonController.PersonAccountDto in) {
        CaredPerson person = requireWithoutAccount(userId, personId);
        person.connect(accounts.create(in.email(), in.password(), Role.self, person.getName()).getId());
    }

    @Transactional
    public void connectAccount(Long userId, Long personId, PersonController.PersonAccountDto in) {
        CaredPerson person = requireWithoutAccount(userId, personId);
        AppUser account = accounts.findByLogin(in.email(), in.password()).filter(u -> u.getRole() == Role.self && !u.isBlocked())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST));
        if (persons.existsByUserId(account.getId())) throw new ResponseStatusException(HttpStatus.CONFLICT);
        person.connect(account.getId());
    }

    private CaredPerson requireWithoutAccount(Long userId, Long personId) {
        if (!caregivers.existsByCaredPersonIdAndUserId(personId, userId)) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        CaredPerson person = persons.findById(personId).orElseThrow();
        if (person.getUserId() != null) throw new ResponseStatusException(HttpStatus.CONFLICT);
        return person;
    }
}
