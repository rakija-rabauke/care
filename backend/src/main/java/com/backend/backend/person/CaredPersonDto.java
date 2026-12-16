package com.backend.backend.person;

public record CaredPersonDto(Long id, String name, Relation relation, String address, String district, String accountEmail) {}
