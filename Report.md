# Calendar App Project Report

## 1. System Architecture and Design Decisions

### 1.1 High-Level Architecture
The application follows a client-server architecture. The frontend is built using React.js and communicates with the backend through RESTful APIs implemented in Java with the Spring Boot framework. Data is stored in an in-file H2 database for simplicity and portability. 

System testing is performed using Playwright, unit and integration testing is handled with JUnit (backend) and Jest (frontend). Code quality tools such as ESLint and Checkstyle are used to enforce coding standards. Test coverage is tracked using JaCoCo for the backend and built-in coverage reporting from Jest for the frontend.

The backend is structured using the **Model-View-Controller (MVC)** architectural pattern. To improve modularity and maintainability, the **"package by feature"** strategy was adopted. Instead of separating the application by layer (e.g., controllers, services, repositories), it is structured by domain features. The main feature packages are:

- **`event`** – responsible for managing the creation, editing, and deletion of events in the calendar.
- **`user`** – responsible for handling user-related operations such as creation and retrieval.
- **`eventuser`** – responsible for managing the relationship between events and users, supporting **shared event functionality**, where multiple users can be linked to a single event.

### 1.2 Frontend Design Decisions
**React.js** was chosen as the frontend framework due to its component-based architecture, reactivity, and widespread community support. React enables a modular and scalable UI development approach that is ideal for building dynamic, interactive applications like a calendar.

**npm** is used as the package manager to manage React dependencies and other frontend tools. It is the de facto standard in the JavaScript ecosystem.

**ESLint** was used for linting JavaScript code to ensure code quality and consistency throughout the frontend development. It helped catch syntax and logic errors early during development.

**Jest** was used not only for testing React components but also to measure **test coverage**, helping ensure components and logic were well-tested and edge cases considered.  
👉 **Jest coverage report** is saved in:  
`calendar-app/src/main/resources/static/react-frontend/coverage/lcov-report/index.html`

### 1.3 Backend Design Decisions
**Spring Boot with Maven** was chosen for backend development due to its rapid development capabilities, large ecosystem, and ease of integrating REST APIs. 

**Maven** was selected over Gradle as the build automation tool for its simplicity, mature ecosystem, and wide adoption in enterprise environments. Its XML-based configuration also made it easier to manage plugins like Checkstyle and JaCoCo, which were used in this project.

**RESTful APIs** were used for communication between the frontend and backend as they provide a stateless and scalable architecture, well-suited for decoupled frontend-backend applications.

An **in-file H2 database** was used for simplicity during development and testing. H2 is lightweight, does not require external setup, and integrates seamlessly with Spring Boot, making it ideal for a small-scale or prototype application.

**JUnit** was used for both **unit and integration testing** of the backend. Integration tests were designed to verify the correct interaction between different layers (controllers, services, repositories) and to ensure consistent behavior of the application under realistic conditions.

**JaCoCo** was integrated to **measure test coverage** in the backend. It provided detailed insights into which parts of the codebase were covered by tests and helped identify untested logic paths.  
👉 **JaCoCo report** is saved in:  
`calendar-app/target/site/jacoco/index.html`

**Checkstyle**, a Java code linter, was used to enforce standard code formatting and style guidelines. It helped maintain consistency and readability in the backend Java codebase.  
👉 **Checkstyle report** is saved in:  
`calendar-app/target/reports/checkstyle.html`

### 1.4 Testing and System Tools

**Playwright** was used for system/end-to-end testing instead of Selenium. Playwright offers a more modern API, automatic waiting, better browser support (Chromium, Firefox, WebKit), and is generally faster and more reliable than Selenium for UI automation tasks. Its integration with modern JavaScript tooling also made it easier to configure and run tests.

### 1.5 Design Alternatives Considered
- **Frontend Alternatives**: Vue.js and Angular were considered but React was chosen due to team familiarity and broader community support.
- **Database Options**: 
  - **Supabase** was considered due to its rich feature set and real-time capabilities. However, it requires user authentication even for basic usage, which added unnecessary complexity for this project. 
  - **MySQL** and **PostgreSQL** were also considered, but **H2** was ultimately preferred for its in-memory capabilities and minimal configuration requirements for a self-contained development setup.
- **System Testing**: Selenium was initially considered, but Playwright’s superior performance, ease of setup, and modern features made it a better fit for this project.

---
