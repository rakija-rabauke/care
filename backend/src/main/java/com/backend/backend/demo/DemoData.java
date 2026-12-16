package com.backend.backend.demo;

import com.backend.backend.message.MessageRepository;
import com.backend.backend.user.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import javax.sql.DataSource;

/** Accounts and requests for trying out the prototype, created once on the first start */
@Component
public class DemoData implements ApplicationRunner {
    private final AppUserRepository users;
    private final MessageRepository messages;
    private final AccountService accounts;
    private final DataSource dataSource;
    private final String password;
    private final boolean admin;

    DemoData(AppUserRepository users, MessageRepository messages, AccountService accounts, DataSource dataSource,
             @Value("${care.demo.password}") String password, @Value("${care.demo.admin:false}") boolean admin) {
        this.users = users;
        this.messages = messages;
        this.accounts = accounts;
        this.dataSource = dataSource;
        this.password = password;
        this.admin = admin;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (password.isBlank()) return;
        if (users.findByEmail("james.s@beispiel.at").isEmpty()) createFamiliesAndVolunteers();
        // separate checks, because databases from before already have the other accounts
        if (admin && users.findByEmail("admin@beispiel.at").isEmpty()) {
            accounts.create("admin@beispiel.at", password, Role.admin, "C.A.R.E. Team");
        }
        if (users.findByEmail("organisation@beispiel.at").isEmpty()) {
            accounts.create("organisation@beispiel.at", password, Role.organisation, "Pflegedienst Beispiel").approve();
        }
        // still waits for the approval
        if (users.findByEmail("neu@beispiel.at").isEmpty()) {
            accounts.create("neu@beispiel.at", password, Role.organisation, "Neue Organisation");
        }
        if (messages.count() == 0) execute("demo-messages-ratings.sql");
    }

    private void createFamiliesAndVolunteers() {
        accounts.create("james.s@beispiel.at", password, Role.relative, "James S.");
        accounts.create("anna.f@beispiel.at", password, Role.relative, "Anna F.");
        accounts.create("walter.b@beispiel.at", password, Role.relative, "Walter B.");
        accounts.create("isabella.m@beispiel.at", password, Role.volunteer, "Isabella M.");
        accounts.create("thomas.k@beispiel.at", password, Role.volunteer, "Thomas K.");
        accounts.create("sabine.r@beispiel.at", password, Role.volunteer, "Sabine R.");
        // no requests yet, far away from the others so that they only see what they create themselves
        accounts.create("peter.w@beispiel.at", password, Role.relative, "Peter W.");
        accounts.create("lisa.h@beispiel.at", password, Role.volunteer, "Lisa H.");
        accounts.create("markus.b@beispiel.at", password, Role.volunteer, "Markus B.");
        execute("demo-data.sql");
    }

    private void execute(String script) {
        new ResourceDatabasePopulator(false, false, "UTF-8", new ClassPathResource(script)).execute(dataSource);
    }
}
