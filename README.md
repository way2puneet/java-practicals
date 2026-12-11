# Java Practicals — companion website

Practical companion website for the textbook **Fundamentals of Java Programming** (BCA (Hons) Semester VI, Guru Nanak Dev University).

Live site: https://way2puneet.github.io/java-practicals/

## What it contains

- **Software installation and configuration** — JDK (Eclipse Temurin), Visual Studio Code with the Extension Pack for Java, MySQL and MySQL Connector/J, the `college` database, troubleshooting (`setup.html`).
- **Chapter-wise programs** — every program of the 10 chapters, code snippets from the chapters made into complete programs, and solutions to the "Write a program" questions (`chNN.html`, one page per program).
- **Syllabus-based lab practicals** — practicals for Sections A–D of the syllabus and its course outcomes, each with aim, requirements, program, explanation, input, actual output, compile/run commands, common errors and viva questions (`labs.html`). These are prepared for the website and are not an official university list.
- **Interactive Java compiler** — a real `javac` and Java virtual machine running in the browser (`compiler.html`).
- **Downloads** — ZIP files of all source files, `college_setup.sql`, the chapter-wise inventory and the syllabus coverage checklist (`downloads.html`, `INVENTORY.md`, `COVERAGE.md`).

## How the outputs were produced

Every output shown on the site comes from actually compiling and running the program (`javac --release 8`, OpenJDK 21) while the site was being built. Nothing was typed in by hand. Thread programs are marked because their output varies from run to run. The JDBC programs could not be run (no MySQL server was available): the book's programs show the output recorded in the textbook, clearly labelled, and the website's own JDBC practicals show no output.

## How the Run buttons work

The browser downloads CheerpJ (a Java virtual machine for the browser) and the OpenJDK 8 compiler in `lib/`. The program is compiled and run on the student's own computer inside the browser; nothing is sent to a server and no database credentials or server keys exist anywhere in the site. Programs that need MySQL have no Run button. See `lib/README.md` for licences and details.

## Structure

```
index.html  setup.html  chapters.html  ch01.html … ch10.html  labs.html
<id>.html          one page per program (p5-12 = Program 5.12, s4-A = snippet, e9-3 = exercise, lab-c8 = practical C8)
compiler.html  downloads.html  inventory.html  coverage.html  search.html
assets/            style.css, site.js, runner.js, search-index.js
img/               setup screenshots (from Chapter 1 of the book)
lib/               javac8-*.jar, jp-launcher-*.jar, README.md
downloads/         chapter-NN.zip, lab-practicals.zip, java-practicals-all.zip, college_setup.sql
missing-screenshots.md   screenshots still to be taken for the MySQL part of setup.html
```

## Deploying

The site is plain HTML, CSS and JavaScript with no build step on GitHub. Push the files to the `main` branch and enable **Settings → Pages → Deploy from a branch → main / (root)**. No backend is needed.
