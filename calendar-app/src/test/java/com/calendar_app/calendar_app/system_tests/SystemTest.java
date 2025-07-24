package com.calendar_app.calendar_app.system_tests;

import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.microsoft.playwright.Browser;
import com.microsoft.playwright.BrowserContext;
import com.microsoft.playwright.BrowserType;
import com.microsoft.playwright.Locator;
import com.microsoft.playwright.Page;
import com.microsoft.playwright.Playwright;
import com.microsoft.playwright.options.AriaRole;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.regex.Pattern;

public class SystemTest {

    // Shared between all tests in this class.
    static Playwright playwright;
    static Browser browser;

    // New instance for each test method.
    BrowserContext context;
    Page page;

    // Get current system date in the format "yyyy-MM-dd"
    String today = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd"));

    @BeforeAll
    static void launchBrowser() {
        playwright = Playwright.create();
        // browser = playwright.chromium().launch();
        browser = playwright.chromium().launch(
                new BrowserType.LaunchOptions()
                        .setHeadless(true)
                        .setSlowMo(100));
    }

    @AfterAll
    static void closeBrowser() {
        BrowserContext context = browser.newContext();
        Page page = context.newPage();
        // Make DELETE request using the page's request context
        page.request().delete("http://localhost:8080/api/events/1");
        page.request().delete("http://localhost:8080/api/users/1");
        page.request().delete("http://localhost:8080/api/users/2");
        playwright.close();
    }

    @BeforeEach
    void createContextAndPage() {
        context = browser.newContext();
        page = context.newPage();
        page.navigate("http://localhost:3000");
    }

    @AfterEach
    void closeContext() {
        context.close();
    }

    // Register a new user
    void registerNewUser(String name, String username, String password) {
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Create Account")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Full Name")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Full Name")).fill(name);
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Full Name")).press("Tab");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Username")).fill(username);
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Username")).press("Tab");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Password").setExact(true))
                .fill(password);
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Password").setExact(true)).press("Tab");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Confirm Password")).fill(password);
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Create Account")).click();
    }

    // log in an existing user
    void loginUser() {
        // If the user does not exist, register them
        if (page.request().get("http://localhost:8080/api/users/getbyusername/jdoe").status() == 404) {
            registerNewUser("John Doe", "jdoe", "johN@d0W");
        } else {
            assertThat(page.locator("#root")).containsText("Welcome back! Please sign in.");
            page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Username")).click();
            page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Username")).fill("jdoe");
            page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Password")).click();
            page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Password")).fill("johN@d0W");
            page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Sign In")).click();
        }
    }

    void createAnEvent() {
        assertThat(page.locator("h1")).containsText("Calendar");
        page.getByTestId("month-view").locator("div").filter(new Locator.FilterOptions().setHasText("23")).nth(3)
                .click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Event Title")).fill("test_event");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Start Date & Time")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Start Date & Time"))
                .fill(today + "T20:00");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("End Date & Time")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("End Date & Time"))
                .fill(today + "T21:00");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Description")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Description")).fill("event description");
        page.locator("select[name=\"tag\"]").selectOption("university");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Event location (optional)")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Event location (optional)"))
                .fill("Passau");
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("#ff9a9e")).click();
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Save")).click();
    }

    @Test
    void shouldLoadLoginPage() {
        assertEquals("Calendar App", page.title());
        // Check if the main heading is present
        assertThat(page.getByRole(AriaRole.HEADING)).containsText("Calendar App");
        // Check if the "Welcome back! Please sign in" text is present
        assertThat(page.locator("#root")).containsText("Welcome back! Please sign in.");
    }

    @Test
    void shouldRegisterNewUser() {
        // If the user is already registered, log them out first
        if (page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("+ New Event")).count() == 1) {
            page.getByTestId("profile-trigger").click();
            page.getByTestId("logout-button").click();
        }
        // Delete event if it exists
        page.request().delete("http://localhost:8080/api/events/1");
        // Delete the users if it exists
        page.request().delete("http://localhost:8080/api/users/1");
        page.request().delete("http://localhost:8080/api/users/2");
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Create Account")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Full Name")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Full Name")).fill("John Doe");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Full Name")).press("Tab");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Username")).fill("jdoe");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Username")).press("Tab");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Password").setExact(true))
                .fill("johN@d0W");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Password").setExact(true)).press("Tab");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Confirm Password")).fill("johN@d0W");
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Create Account")).click();
        assertThat(page.locator("h1")).containsText("Calendar");
        assertThat(page.getByTestId("calendar-container")).containsText("🌍 UTC");
        assertThat(page.getByTestId("profile-avatar")).containsText("JD");
    }

    @Test
    void shouldAllowUserLogin() {
        // If the user is already logged in, log them out first
        if (page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("+ New Event")).count() == 1) {
            page.getByTestId("profile-trigger").click();
            page.getByTestId("logout-button").click();
        }
        // If the user does not exist, register them
        if (page.request().get("http://localhost:8080/api/users/getbyusername/jdoe").status() == 404) {
            registerNewUser("John Doe", "jdoe", "johN@d0W");
            assertThat(page.locator("h1")).containsText("Calendar");
            assertThat(page.getByTestId("calendar-container")).containsText("🌍 UTC");
            assertThat(page.getByTestId("profile-avatar")).containsText("JD");
        }
        // In the login page, if the user exists, log them in
        else {
            assertThat(page.locator("#root")).containsText("Welcome back! Please sign in.");
            page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Username")).click();
            page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Username")).fill("jdoe");
            page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Password")).click();
            page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Password")).fill("johN@d0W");
            page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Sign In")).click();
            assertThat(page.locator("h1")).containsText("Calendar");
            assertThat(page.getByTestId("calendar-container")).containsText("🌍 UTC");
            assertThat(page.getByTestId("profile-avatar")).containsText("JD");
        }
    }

    @Test
    void shouldAllowUserLogOut() {
        // log in the user first if he's not already logged in
        if (page.getByText("Welcome back! Please sign in.").count() == 1) {
            loginUser();
        }
        assertThat(page.locator("h1")).containsText("Calendar");
        page.getByTestId("profile-trigger").click();
        assertThat(page.getByTestId("logout-button")).containsText("🚪Logout");
        page.getByTestId("logout-button").click();
        assertThat(page.locator("#root")).containsText("Welcome back! Please sign in.");
    }

    @Test
    void shouldChangePassword() {
        // log in the user first if he's not already logged in
        if (page.getByText("Welcome back! Please sign in.").count() == 1) {
            loginUser();
        }
        assertThat(page.locator("h1")).containsText("Calendar");
        assertThat(page.getByTestId("calendar-container")).containsText("+ New Event");
        page.getByTestId("profile-trigger").click();
        assertThat(page.getByTestId("change-password-button")).containsText("🔒Change Password");
        page.getByTestId("change-password-button").click();
        page.getByTestId("current-password-input").click();
        page.getByTestId("current-password-input").fill("johN@d0W");
        page.getByTestId("new-password-input").click();
        page.getByTestId("new-password-input").fill("d0W@johN");
        page.getByTestId("confirm-password-input").click();
        page.getByTestId("confirm-password-input").fill("d0W@johN");
        page.getByTestId("update-password-button").click();
        assertThat(page.getByTestId("password-message")).containsText("Password changed successfully!");

        page.getByTestId("current-password-input").click();
        page.getByTestId("current-password-input").fill("d0W@johN");
        page.getByTestId("new-password-input").click();
        page.getByTestId("new-password-input").fill("johN@d0W");
        page.getByTestId("confirm-password-input").click();
        page.getByTestId("confirm-password-input").fill("johN@d0W");
        page.getByTestId("update-password-button").click();
        assertThat(page.getByTestId("password-message")).containsText("Password changed successfully!");
    }

    @Test
    void shouldCreateEvent() {
        // log in the user first if he's not already logged in
        if (page.getByText("Welcome back! Please sign in.").count() == 1) {
            loginUser();
        }
        // delete any existing event with ID 1
        page.request().delete("http://localhost:8080/api/events/1");
        assertThat(page.locator("h1")).containsText("Calendar");
        page.getByTestId("month-view").locator("div").filter(new Locator.FilterOptions().setHasText("23")).nth(3)
                .click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Event Title")).fill("test_event");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Start Date & Time")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Start Date & Time"))
                .fill(today + "T20:00");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("End Date & Time")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("End Date & Time"))
                .fill(today + "T21:00");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Description")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Description")).fill("event description");
        page.locator("select[name=\"tag\"]").selectOption("university");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Event location (optional)")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Event location (optional)"))
                .fill("Passau");
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("#ff9a9e")).click();
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Save")).click();
        assertThat(page.getByTestId("month-view")).containsText("test_event");
        page.getByText("test_event").click();
        assertThat(page.locator("#modal-title")).containsText("Edit Event");
    }

    @Test
    void shouldHaveMonthlyWeeklyDailyView() {
        // log in the user first if he's not already logged in
        if (page.getByText("Welcome back! Please sign in.").count() == 1) {
            loginUser();
        }
        // if there is no event with the title "test_event", create one
        if (page.request().get("http://localhost:8080/api/events/getbytitle/test_event").status() == 404) {
            createAnEvent();
        }
        assertThat(page.locator("h1")).containsText("Calendar");
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Month")).click();
        assertThat(page.getByTestId("month-view")).containsText("test_event");
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Week")).click();
        assertThat(page.getByTestId("week-view")).containsText("test_event8:00 PM - 9:00 PM");
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Day")).click();
        assertThat(page.getByTestId("day-view")).containsText("test_event8:00 PM - 9:00 PM");
    }

    @Test
    void shouldBeAbleToEditEvent() {
        // log in the user first if he's not already logged in
        if (page.getByText("Welcome back! Please sign in.").count() == 1) {
            loginUser();
        }
        // if there is no event with the title "test_event", create one
        if (page.request().get("http://localhost:8080/api/events/getbytitle/test_event").status() == 404) {
            createAnEvent();
        }
        page.getByText("test_event").click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Event Title")).fill("updated_event");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Start Date & Time")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Start Date & Time"))
                .fill(today + "T21:00");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("End Date & Time")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("End Date & Time"))
                .fill(today + "T21:30");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Description")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Description"))
                .fill("event description UPDATED");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Event location (optional)")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Event location (optional)"))
                .fill("Berlin");
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("#f39c12")).click();
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Update")).click();
        page.getByText("updated_event").click();
        assertThat(page.getByTestId("month-view")).containsText("updated_event");
        // delete the event after editing
        page.request().delete("http://localhost:8080/api/events/1");
    }

    @Test
    void shouldBeAbleToDeleteEvent() {
        // log in the user first if he's not already logged in
        if (page.getByText("Welcome back! Please sign in.").count() == 1) {
            loginUser();
        }
        // if there is no event with the title "test_event", create one
        if (page.request().get("http://localhost:8080/api/events/getbytitle/test_event").status() == 404) {
            createAnEvent();
        }
        assertThat(page.getByTestId("month-view")).containsText("test_event");
        page.getByText("test_event").click();
        assertThat(page.locator("form")).containsText("Delete");
        page.onceDialog(dialog -> {
            System.out.println(String.format("Dialog message: %s", dialog.message()));
            dialog.accept();
        });
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Delete")).click();
        assertThat(page.getByTestId("month-view")).not().containsText("test_event");
    }

    @Test
    void shouldBeAbleToHaveRecurringEvents() {
        // log in the user first if he's not already logged in
        if (page.getByText("Welcome back! Please sign in.").count() == 1) {
            loginUser();
        }
        page.request().delete("http://localhost:8080/api/events/1"); // Delete any existing event with ID 1
        assertThat(page.locator("h1")).containsText("Calendar");
        page.getByTestId("month-view").locator("div").filter(new Locator.FilterOptions().setHasText("23")).nth(3)
                .click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Event Title")).fill("test_event");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Start Date & Time")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Start Date & Time"))
                .fill(today + "T20:00");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("End Date & Time")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("End Date & Time"))
                .fill(today + "T21:00");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Description")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Description")).fill("event description");
        page.locator("select[name=\"repeat\"]").selectOption("DAILY");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Event location (optional)")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Event location (optional)"))
                .fill("Passau");
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("#ff9a9e")).click();
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Save")).click();
        assertThat(page.getByTestId("month-view")).containsText("test_event");
        assertThat(page.getByTestId("month-view")).containsText("test_event↻");
    }

    @Test
    void shouldHaveAllDayEvents() {
        // log in the user first if he's not already logged in
        if (page.getByText("Welcome back! Please sign in.").count() == 1) {
            loginUser();
        }
        page.request().delete("http://localhost:8080/api/events/1"); // Delete any existing event with ID 1
        assertThat(page.locator("h1")).containsText("Calendar");
        page.getByTestId("month-view").locator("div").filter(new Locator.FilterOptions().setHasText("23")).nth(3)
                .click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Event Title")).fill("test_event");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Start Date & Time")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Start Date & Time"))
                .fill(today + "T20:00");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("End Date & Time")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("End Date & Time"))
                .fill(today + "T21:00");
        page.getByRole(AriaRole.CHECKBOX, new Page.GetByRoleOptions().setName("All Day Event")).check();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Description")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Description")).fill("event description");
        page.locator("select[name=\"tag\"]").selectOption("university");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Event location (optional)")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Event location (optional)"))
                .fill("Passau");
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("#ff9a9e")).click();
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Save")).click();
        assertThat(page.getByTestId("month-view")).containsText("test_event");

        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Day")).click();
        assertThat(page.getByTitle("test_event")).isVisible();
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Week")).click();
        assertThat(page.getByTitle("test_event")).isVisible();
    }

    @Test
    void shouldHaveTimezoneSupport() {
        // log in the user first if hes not already logged in
        if (page.getByText("Welcome back! Please sign in.").count() == 1) {
            loginUser();
        }
        // if there is no event with the title "test_event", create one
        if (page.request().get("http://localhost:8080/api/events/getbytitle/test_event").status() == 404) {
            createAnEvent();
        }
        assertThat(page.locator("h1")).containsText("Calendar");
        assertThat(page.getByTestId("calendar-container")).containsText("🌍 UTC");
        page.getByTestId("profile-trigger").click();
        page.getByTestId("view-profile-button").click();
        page.getByTestId("change-timezone-button").click();
        page.getByTestId("timezone-select").selectOption("Europe/Berlin");
        page.getByTestId("update-timezone-button").click();
        assertThat(page.getByTestId("message")).containsText("Timezone updated successfully!");
        assertThat(page.getByTestId("user-timezone")).containsText("Timezone: Europe/BerlinChange");
        page.getByTestId("calendar-button").click();
        assertThat(page.getByTestId("calendar-container")).containsText("🌍 Europe/Berlin");
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Day")).click();
        assertThat(page.getByTestId("day-view")).containsText("test_event10:00 PM - 11:00 PM");
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Week")).click();
        assertThat(page.getByTestId("week-view")).containsText("test_event10:00 PM - 11:00 PM");

        // Revert timezone to UTC
        page.getByTestId("profile-trigger").click();
        page.getByTestId("view-profile-button").click();
        page.getByTestId("change-timezone-button").click();
        page.getByTestId("timezone-select").selectOption("UTC");
        page.getByTestId("update-timezone-button").click();
    }

    @Test
    void shouldHaveSharableEvents() {
        // need 2 different users for this test
        // First user registration,login and logout
        if (page.getByText("Welcome back! Please sign in.").count() == 1) {
            loginUser();
            page.getByTestId("profile-trigger").click();
            page.getByTestId("logout-button").click();
        }
        // second user registration, login and logout
        registerNewUser("Jack Sparrow", "jspa", "jacK@sP4");
        page.getByTestId("profile-trigger").click();
        page.getByTestId("logout-button").click();

        // log in the first user again
        loginUser();
        // if there is no event with the title "test_event", create one
        if (page.request().get("http://localhost:8080/api/events/getbytitle/test_event").status() == 404) {
            createAnEvent();
        }

        page.getByText("test_event").click();
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Share")).click();
        assertThat(page.getByTestId("calendar-container")).containsText("Share Link");
        assertThat(page.getByTestId("calendar-container")).containsText("Copy");
        assertThat(page.getByText("John Doe@jdoeTimezone: UTCOwner")).isVisible();
        page.getByRole(AriaRole.COMBOBOX, new Page.GetByRoleOptions().setName("Enter username to invite")).click();
        page.getByRole(AriaRole.COMBOBOX, new Page.GetByRoleOptions().setName("Enter username to invite"))
                .fill("jspa");
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Invite")).click();
        assertThat(page.getByText("Share LinkAnyone with this")).isVisible();
        assertThat(page.getByTestId("calendar-container")).containsText("John Doe@jdoeTimezone: UTCOwner");
        assertThat(page.getByTestId("calendar-container"))
                .containsText("Jack Sparrow@jspaTimezone: UTCCan ViewCan EditRemove");
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Done")).click();
        // log out the first user
        page.getByTestId("profile-trigger").click();
        page.getByTestId("logout-button").click();
        // log in the second user
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Username")).click();
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Username")).fill("jspa");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Username")).press("Tab");
        page.getByRole(AriaRole.TEXTBOX, new Page.GetByRoleOptions().setName("Password")).fill("jacK@sP4");
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Sign In")).click();
        assertThat(page.getByTestId("month-view")).containsText("test_event👥");
        page.getByText("test_event👥").click();
        assertThat(page.getByText("Edit EventView Only👤Event")).isVisible();
        assertThat(page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Leave Event"))).isVisible();
        assertThat(page.locator("#modal-title")).containsText("View Only");
        // delete the event after editing
        page.request().delete("http://localhost:8080/api/events/1");
        // delete the users after testing
        page.request().delete("http://localhost:8080/api/users/1");
        page.request().delete("http://localhost:8080/api/users/2");
    }

    @Test
    void shouldBeAbleToFilterEvents() {
        // log in the user first if he's not already logged in
        if (page.getByText("Welcome back! Please sign in.").count() == 1) {
            loginUser();
        }
        // if there is no event with the title "test_event", create one
        if (page.request().get("http://localhost:8080/api/events/getbytitle/test_event").status() == 404) {
            createAnEvent();
        }
        page.locator("div")
                .filter(new Locator.FilterOptions()
                        .setHasText(Pattern.compile("^Sharing:All EventsMy EventsShared Events$")))
                .getByRole(AriaRole.COMBOBOX).selectOption("owned");
        page.locator("div")
                .filter(new Locator.FilterOptions()
                        .setHasText(Pattern.compile("^Sharing:All EventsMy EventsShared Events$")))
                .getByRole(AriaRole.COMBOBOX).selectOption("shared");
        assertThat(page.getByTitle("test_event")).not().isVisible();
        page.locator("div")
                .filter(new Locator.FilterOptions()
                        .setHasText(Pattern.compile("^Sharing:All EventsMy EventsShared Events$")))
                .getByRole(AriaRole.COMBOBOX).selectOption("owned");
        assertThat(page.getByTitle("test_event")).isVisible();
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("All Tags ▼")).click();
        page.locator("div").filter(new Locator.FilterOptions().setHasText(Pattern.compile("^Personal$"))).click();
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("selected ▼")).click();
        page.locator("div").filter(new Locator.FilterOptions().setHasText(Pattern.compile("^Work$"))).click();
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("selected ▼")).click();
        page.getByText("University").click();
        assertThat(page.getByTestId("month-view")).containsText("test_event");
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("All Colors ▼")).click();
        page.locator("div:nth-child(4)").first().click();
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("1 selected ▼")).click();
        assertThat(page.getByTestId("month-view")).containsText("test_event");
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("1 selected ▼")).click();
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("All Types ▼")).click();
        page.locator("div").filter(new Locator.FilterOptions().setHasText(Pattern.compile("^No Repeat$"))).click();
        assertThat(page.getByTestId("calendar-container")).containsText("1 selected");
        page.locator("div").filter(new Locator.FilterOptions().setHasText(Pattern.compile("^Repeat:1 selected▼$")))
                .getByRole(AriaRole.BUTTON).click();
        page.locator("div").filter(new Locator.FilterOptions().setHasText(Pattern.compile("^Daily$"))).click();
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("2 selected ▼")).click();
        page.getByText("No Repeat").click();
        page.getByLabel("All Day:").selectOption("normal");
        page.getByLabel("All Day:").selectOption("allDay");
        //clear all filters
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Clear")).click();
        assertThat(page.getByTestId("month-view")).containsText("test_event");
    }
}