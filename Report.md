# Calendar Application Project Report

## 1. System Architecture and Design Decisions

The web based calendar application follows a client-server architecture. The frontend is built using React.js and communicates with the backend through RESTful APIs implemented in Java with the Spring Boot framework. Data is stored in an in-file H2 database for simplicity and portability. 

System testing is performed using Playwright, unit and integration testing is handled with JUnit (backend) and Jest (frontend). Code quality tools such as ESLint and Checkstyle are used to enforce coding standards. Test coverage is tracked using JaCoCo for the backend and built-in coverage reporting from Jest for the frontend.

### 1.1 Backend

#### 1.1.1 Architecture – MVC Pattern
The backend is structured using the **Model-View-Controller (MVC)** architectural pattern. To improve modularity and maintainability, the **"package by feature"** strategy was adopted. Instead of separating the application by layer (e.g., controllers, services, repositories), it is structured by domain features. The main feature packages are:

- **`event`** – responsible for managing the creation, editing, and deletion of events in the calendar.
- **`user`** – responsible for handling user-related operations such as creation and retrieval.
- **`eventuser`** – responsible for managing the relationship between events and users, supporting **shared event functionality**, where multiple users can be linked to a single event.

#### 1.1.2 Design Decisions
**Spring Boot with Maven** was chosen for backend development due to its rapid development capabilities, large ecosystem, and ease of integrating REST APIs. 

**Maven** was selected over Gradle as the build automation tool for its simplicity, mature ecosystem, and wide adoption in enterprise environments. Its XML-based configuration also made it easier to manage plugins like Checkstyle and JaCoCo, which were used in this project.

**RESTful APIs** were used for communication between the frontend and backend as they provide a stateless and scalable architecture, well-suited for decoupled frontend-backend applications.

An **in-file H2 database** was used for simplicity during development and testing. H2 is lightweight, does not require external setup, and integrates seamlessly with Spring Boot, making it ideal for a small-scale or prototype application.

**JUnit** was used for both **unit and integration testing** of the backend. Integration tests were designed to verify the correct interaction between different layers (controllers, services, repositories) and to ensure consistent behavior of the application under realistic conditions.

**JaCoCo** was integrated to **measure test coverage** in the backend. It provided detailed insights into which parts of the codebase were covered by tests and helped identify untested logic paths.  

**JaCoCo report** is saved in:  
`calendar-app/target/site/jacoco/index.html`

**Checkstyle**, a Java code linter, was used to enforce standard code formatting and style guidelines. It helped maintain consistency and readability in the backend Java codebase.  

**Checkstyle report** is saved in:  
`calendar-app/target/reports/checkstyle.html`

### 1.2 Frontend

#### 1.2.1 Architecture – Component-Based Structure
The frontend is built using React.js and follows a **component-based architecture**, which aligns with modern best practices for React applications. Each UI element is encapsulated within a reusable component that contains its logic and styling.

**Folder Structure:**
- `components/`: Contains UI components like `Calendar`, `Dashboard`, `EventModal`, etc. Each component includes its JavaScript logic and corresponding CSS file.
- `context/`: Contains React Context modules for managing global state, such as authentication (`AuthContext.js`).
- `services/`: Contains modules for interacting with backend APIs (`api.js`).
- `utils/`: Includes utility functions or helper logic that is shared across components. This promotes **code reuse** and separation of concerns for non-UI logic.

This structure promotes separation of concerns, reusability, and scalability, simplifying future feature development and maintenance.

#### 1.2.2 Design Decisions
**React.js** was chosen as the frontend framework due to its component-based architecture, reactivity, and widespread community support. React enables a modular and scalable UI development approach that is ideal for building dynamic, interactive applications like a calendar.

**npm** is used as the package manager to manage React dependencies and other frontend tools. It is the de facto standard in the JavaScript ecosystem.

**ESLint** was used for linting JavaScript code to ensure code quality and consistency throughout the frontend development. It helped catch syntax and logic errors early during development.

**Jest** was used not only for testing React components but also to measure **test coverage**, helping ensure components and logic were well-tested and edge cases considered.  

**Jest coverage report** is saved in:  
`calendar-app/src/main/resources/static/react-frontend/coverage/lcov-report/index.html`

### 1.3 Testing and System Tools

**Postman** was used extensively to test **REST API endpoints** before frontend integration, ensuring backend functionality could be independently verified early in development

**Playwright** was used for system/end-to-end testing instead of Selenium. Playwright offers a more modern API, automatic waiting, better browser support (Chromium, Firefox, WebKit), and is generally faster and more reliable than Selenium for UI automation tasks. Its integration with JUnit tooling also made it easier to configure and run tests.

### 1.4 Design Alternatives Considered
- **Frontend Alternatives**: Vue.js and Angular were considered but React was chosen due to team familiarity and broader community support.
- **Database Options**: 
  - **Supabase** was considered due to its rich feature set and real-time capabilities. However, it requires user authentication even for basic usage, which added unnecessary complexity for this project. 
  - **MySQL** and **PostgreSQL** were also considered, but **H2** was ultimately preferred for its in-memory capabilities and minimal configuration requirements for a self-contained development setup.
- **System Testing**: Selenium was initially considered, but Playwright’s superior performance, ease of setup, and modern features made it a better fit for this project.

---

## 2. Used LLMs and AI-Based Tools

### 2.1 OpenAI GPT-4o and GPT-4.1 mini (via ChatGPT)

**ChatGPT (GPT-4o and GPT-4.1 mini)** was used primarily for planning, debugging, and test support outside of the IDE. Its main contributions include:

- **Requirements Analysis**: Used to translate high-level application goals into **user stories**, with detailed **tasks** and **acceptance criteria**. This helped establish a well-structured development roadmap.

- **Debugging and Test Fixes**: When tests generated by other tools failed repeatedly, ChatGPT was used to **analyze stack traces**, suggest **alternative logic**, and provide guidance for resolving corner cases.

### 2.2 Claude Sonnet 4 (via GitHub Copilot in VSCode, Agent Mode)

**Claude Sonnet 4** was used extensively for hands-on development and automation directly within the IDE:

- **Code Implementation**: Provided intelligent code completion and scaffolding primarily across the **frontend (React)**.

- **Test Generation**: Used to generate **unit tests**, especially in Jest for the frontend. It also helped with mocking and test data setup.

- **CI/CD Pipeline Creation**: It generated the **GitHub Actions workflow** used in this project.

This made Claude Sonnet 4 the primary tool for in-editor productivity.

### 2.3 OpenAI GPT-4.1 (via GitHub Copilot in VSCode, Agent Mode)

When the **monthly usage limit** of Claude Sonnet 4 was reached, GitHub Copilot switched to **GPT-4.1** as a fallback model.

- **Test Generation**:  GPT-4.1 was primarily used to continue **generating unit tests**, especially for frontend components.

- **Consistent Coverage Support**: Maintained productive test generation without disruption, offering nearly equivalent quality for test structure and logic compared to Claude Sonnet 4.

### 2.4 GitHub Copilot code review

**GitHub Copilot**, was used as a **Code Reviewer for Pull Requests** which automatically suggested improvements and flagged issues in pull requests, including style issues, potential errors, and minor logic errors.

---

## 3. Where did the AI Tools work well?

The LLM-based tools used throughout the project significantly improved development efficiency and quality, especially during planning, implementation, testing, and code review phases.

- **OpenAI GPT-4 (via ChatGPT)** was particularly effective during the planning stage. It helped convert high-level requirements into concrete **user stories** with relevant and actionable tasks. Most of the suggestions were directly usable and required minimal adjustments, helping to streamline early project scoping.

  e.g.:  
  **Prompt:**  
  Make user stories from the following requirements in the format:

    As a \<role>,  
    I want \<goal/need>,  
    so that \<benefit>.

  The user stories should follow INVEST properties.  
  Add concrete tasks 
  add acceptance criteria in the following format:   

  Given \<precondition>  
  When \<action>  
  Then \<expected result>

  The acceptance criteria should be
  Statements with a clear pass/fail result:  
  - Written in a way that is understandable for customers  
  - Specify functional and non-functional requirements  
  - Describe the goal, not the solution

  Functional Requirements:
  - User Management: Users must be able to register, log in, log out, and change their 
  password.
  - Calendar View: The calendar should support both monthly and daily views. All events
  scheduled for the selected time period must be displayed accordingly.
  - Add Events: Users must be able to create events. Each event must include at least a title, description, start date/time, and end date/time.
  - Edit and Delete Events: Users must be able to modify all event details and delete events.
  - Reminders: Users should receive browser notifications for upcoming events (only if the
  calendar is open).
  - Recurring Events: Events may be set to repeat (e.g., daily, weekly, monthly).
  - Event Tags: Events must be taggable with user-defined tags (e.g., work, personal, university).
  - Data Persistence: All event data must be stored in a database and remain accessible
  after leaving the page and logging back in later.

  Non-Functional Requirements:
  - Usability: The user interface should be clear, intuitive, and modern. The application
  must be responsive and function well on both desktop and mobile devices.
  - Security: The application must validate user input, hash passwords securely, and use
  safe authentication methods (e.g., sessions or tokens).
  - Performance: The application should load within one second on any device with a
  stable internet connection.  
    
  **Result:**  The prompt generated 13 user stories based on the requirements specified. 
  [Requirement 1](https://github.com/se2p/ss25-ai-lab-final-project-695roshan/issues/1),
  [Requirement 2](https://github.com/se2p/ss25-ai-lab-final-project-695roshan/issues/2)  

    ![image info](./screenshots/chatgpt-1.png)
    ![image info](./screenshots/chatgpt-2.png)  
- **Claude Sonnet 4 (used in agent mode via GitHub Copilot in VSCode)**, demonstrated strong contextual awareness during the coding and testing phase. It could:
  - Analyze the existing files in the project repository.
  - Modify or generate code directly within those files and create new files if requried.
  - Copy coding style from one file to another.
  - Operate with minimal input, often needing just short and high-level instructions.
  - Add unit tests from missing lines in files based on coverage reports to increase the line coverage.
  - Provide a detailed summary of what was implemented and often these were saved in a markdown file. All AI generated markdown files can be found in: `calendar-app/docs` 
  - Suggest appropriate **CLI commands** to manually verify functionality (e.g., running tests or builds).
  - Read outputs from the terminal on running tests and fix the failed ones iteratively.

    e.g.:  
      **Prompt:** Write the unit tests for user repository similar to the event repository tests  
      **Result:** Analyzed the existing EventRepository class, tests and all other relevant files, and implemented similar tests for the UserRepository class. It also provided a summary of the tests and their functionality. 

      ![image info](./screenshots/cs4-1.png)
      ![image info](./screenshots/cs4-2.png)
      ![image info](./screenshots/cs4-3.png)

- Both **Claude Sonnet 4** and **GPT-4.1** (used via GitHub Copilot in Agent Mode) were highly effective at **iterative debugging and refinement**. When a feature or test did not work as expected, they could:
  - Interpret error messages or failing test output.
  - Analyze the **root cause** of the issue.
  - Automatically suggest and apply meaningful fixes.
  - Continue iterating on the solution based on additional prompts, behaving much like a collaborative developer.
  - Create new files with only repeatedly failing tests to test and debug in isolation.
  - Add debug statements to the code primarily for logging into the console (`console.log` or `System.out.println`) for the user to get an idea about the issue as well.

    eg:  
      **Prompt:** ● Calendar Component › Event Repetition Functionality › All-Day Repeated Events › handles all-day repeated events correctly  
      this test is failing fix this by updating only the test file

      **Result:**
      ![image info](./screenshots/cs4-4.png)

      **Prompt:** Creating an optimized production build...
        Treating warnings as errors because process.env.CI = true.
        Most CI servers set it automatically.
        Failed to compile.
        [eslint]
        src/components/Calendar.js
        Line 228:9: 'getEventsForDate' is assigned a value but never used no-unused-vars.  
        this is causing an error in the build, fix this and also similar issues if you find any

      **Result:**
      ![image info](./screenshots/cs4-5.png)
      
- **GitHub Copilot** also provided strong support during **pull request reviews**. It generated a **Pull Request Overview**, that summmarizes what the pull request does, the key changes and reviews on the changes.  
It offered comments (suggestions) for:
  - Code simplification.
  - Highlighting potential bugs.
  - Identifying unused variables or redundant logic.
  - Enforcing stylistic and structural consistency.

  e.g.: [PR Review 1](https://github.com/se2p/ss25-ai-lab-final-project-695roshan/pull/18),
  [PR Review 2](https://github.com/se2p/ss25-ai-lab-final-project-695roshan/pull/19),
  [PR Review 3](https://github.com/se2p/ss25-ai-lab-final-project-695roshan/pull/20),
  [PR Review 4](https://github.com/se2p/ss25-ai-lab-final-project-695roshan/pull/21)


Overall, the AI tools enhanced development speed, reduced cognitive load, and provided practical assistance in areas ranging from planning and writing code to testing and continuous integration.

---

## 4. Where did the AI-tools not work as intended?

While the AI tools provided substantial assistance, several limitations affected their reliability in certain scenarios. Below are problems along with the strategies used to adapt or mitigate these issues:

### 4.1 Overcomplication of Small Changes (especially CSS)  
  Claude Sonnet 4 (in agent mode via GitHub Copilot in VSCode) occasionally over-engineered solutions for small layout or styling tweaks. For example, a simple alignment fix in CSS was often handled by suggesting complete rewrites of styled components or unnecessary abstraction layers.

  ![image info](./screenshots/cs4-6.png)

   **Adaptation**:  
    To resolve this, I had to ask the model to simplify things and even had to **manually inspect the rendered styles and the corresponding CSS**. Once the actual problem was located (such as a alignment of form submit buttons, borders or paddings of elements, etc.), I would **pinpoint the exact issue myself** and prompt the model to fix that narrowly defined case instead of relying on broad automated rewrites. Even attaching a screenshot depicting the issue, failed to solve the issues for the frontend as the model was unable to detect the cause.

  ![image info](./screenshots/cs4-7.png)

### 4.2 GPT-4.1 false claims (in agent mode via GitHub Copilot in VSCode)  
  GPT-4.1 occasionally claimed to have modified or added code in files that it hadn’t actually touched. This created confusion and frustration.

  ![image info](./screenshots/gpt4-1.png)

  **Adaptation**:  
    I learned to **prompt assertively**, directly stating: *“You did not do anything!”*  
    In many cases, I had to **repeat this correction multiple times** until the model did changes to the actual files. Over time, this improved the consistency of the output but required firm prompting.
  
  ![image info](./screenshots/gpt4-2.png)
  
### 4.3 Terminal Log Misinterpretation in Agent Mode (Claude Sonnet 4 and GPT-4.1)  
  Both Claude Sonnet 4 and GPT-4.1 via GitHub Copilot in VSCode struggled to read test logs or console output from the terminal. Despite setting longer timeouts for slow-running tests or scripts, the models prematurely assumed that tests failed to start or were misconfigured.

  ![image info](./screenshots/cs4-8.png)

  ![image info](./screenshots/cs4-9.png)
  **Adaptation**:  
    There was **no consistent workaround** for this issue. I had to **manually copy and paste logs** into the chat to provide the necessary context. Occasionally, running tests in `--silent` or reduced-output mode helped avoid premature conclusions by the LLM, but this was not reliable. Most of the time, the model could not **wait for asynchronous output** and made incorrect assumptions, which required manual debugging outside the agent flow.
  
  
These experiences highlighted both the promise and the current limitations of LLM-based development tools. In each case, carefully tuning the way I interacted with the models helped mitigate—but not entirely eliminate—friction.

---

## 5. Missing AI Tools

While current AI tools significantly accelerated development and testing, several key limitations exposed areas where more advanced or purpose-built tools would have been beneficial. In particular, the following gaps stood out:

- **AI that can visually and Functionally debug the frontend**:  
  Existing models like OpenAI GPT-4.1 and Claude Sonnet 4 can reason about React components and CSS by analyzing code or interpreting textual descriptions. However, they fall short in **understanding the actual rendered frontend**, even when screenshots are provided. Their suggestions often rely on developer input and assumptions rather than direct visual inspection or DOM state.

  A more effective AI tool would be able to:
  - **Interact with the running frontend** in a browser-like environment.
  - Visually detect layout or interaction issues.
  - Modify both styling and logic accordingly.
  - Validate the fix by rerendering or snapshot-testing the UI.

- **LLMs that can wait for and fully parse terminal output**:  
  Current AI agents (e.g., Claude Sonnet 4 and GPT-4.1 in GitHub Copilot) **cannot handle long-running terminal processes** or parse multi-line logs effectively. They often terminate too early or misunderstand what the logs indicate.

  An ideal tool would:
  - **Wait for asynchronous processes** like full test suites or builds to complete.
  - **Understand and reason about long stack traces and error logs**.
  - Suggest actionable changes without needing manual copying and pasting of logs into the prompt.

- **AI that can reliably conduct system tests**:  
  One major gap was the lack of a reliable AI-based solution to **automate end-to-end or system tests**. While tools like Playwright were used for system testing, setting up and executing these tests still required full manual effort.

  A future tool that could:
  - Write, run, and iterate on system-level test scripts autonomously.
  - Handle authentication, navigation, and backend interaction flows.
  - Validate UI and API interactions end-to-end.

  would have significantly reduced manual effort and improved test coverage for critical workflows.

These tools, if developed, would fill major gaps in the AI-assisted development lifecycle and push the boundary beyond localized code generation toward truly integrated and autonomous development support.

## 6. Custom Features Overview

The 3 custom features which were designed and implemented for the Calendar Application are listed below. 
### 6.1 Coloring of Events

**Description**:  
This feature allows users to assign a color to each event. A set of 10 different pastel colors was added to the event creation and editing forms, and the selected color is saved to the event model in the backend. In the calendar UI, this color is rendered as the color for the event block, helping users visually distinguish between event types or categories.

**Design Choices**:  
A predefined set of colors was used to maintain visual consistency and prevent accessibility issues. The color value is persisted in the database and rendered dynamically in the frontend.

**Related Issue**: [#14 - Event Color Coding](https://github.com/se2p/ss25-ai-lab-final-project-695roshan/issues/14)  
**Pull Request**: [#20 - added calendar with daily, weekly and monthly views with option to add, edit and delete events by logged in user](https://github.com/se2p/ss25-ai-lab-final-project-695roshan/pull/20)

---

### 6.2 All-Day Events

**Description**:  
This feature allows users to mark an event as “All-Day” to indicate it spans the entire day without a defined start and end time. An "All-Day" checkbox was added to the event form. When selected, the time values are hidden and the event appears at the top of the calendar in the all-day section.

**Design Choices**:  
The backend model includes a boolean flag to represent whether an event is all-day. Conditional rendering logic in the frontend toggles visibility of time inputs. The calendar view uses this flag to render such events differently from time-specific ones.

**Related Issue**: [#16 - All-Day Events](https://github.com/se2p/ss25-ai-lab-final-project-695roshan/issues/16)  
**Pull Request**: [#20 - added calendar with daily, weekly and monthly views with option to add, edit and delete events by logged in user](https://github.com/se2p/ss25-ai-lab-final-project-695roshan/pull/20)

---

### 6.3 Event Filtering (Shared, Color, Tag, Recurrence)

**Description**:  
To enhance calendar usability, a filtering system was implemented. Users can filter events based on ownership (shared or not), assigned color, tags, all day events, or recurrence patterns. This allows focused viewing of specific subsets of events.

**Design Choices**:  
A filter panel was added to the calendar screen. Multiple values can be selected at the same time for each filter. The filter logic is implemented in the frontend to fetch filtered data. A "Clear Filters" button resets all filters and restores the default view.

**Related Issue**: [#15 - Filter Events by Ownership, Tag, Color or Recurrence](https://github.com/se2p/ss25-ai-lab-final-project-695roshan/issues/15)  
**Pull Request**: [#24 - Added event filter functionality](https://github.com/se2p/ss25-ai-lab-final-project-695roshan/pull/24)

---
