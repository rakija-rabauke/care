package com.backend.backend.user;

/** What other users may see of an account: first name and first letter of the last name */
public record UserRef(Long id, String name) {
    public static UserRef of(AppUser user) {
        return new UserRef(user.getId(), shorten(user.getFullName()));
    }

    public static String shorten(String fullName) {
        String[] names = fullName.strip().split("\\s+");
        return names.length == 1 ? names[0] : names[0] + " " + names[names.length - 1].charAt(0) + ".";
    }
}
