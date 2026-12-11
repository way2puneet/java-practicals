# Missing screenshots

The setup page shows a clearly marked placeholder for each of these. Take the screenshot on Windows, save it as `img/<name>.jpg` (about 1000 px wide), and replace the placeholder `<figure class="shot ph">…</figure>` in `setup.html` with `<figure class="shot"><img src="img/<name>.jpg" alt="…"><figcaption>…</figcaption></figure>`.

| Name | Screenshot needed | Section of setup.html |
|---|---|---|
| mysql-setup-type | Setup type screen of the MySQL installer | 6.1 Install MySQL Server |
| mysql-port | Type and Networking screen showing port 3306 | 6.1 Install MySQL Server |
| mysql-root-password | Accounts and Roles screen with the root password | 6.1 Install MySQL Server |
| mysql-service | Windows Service screen of the MySQL installer | 6.1 Install MySQL Server |
| vscode-referenced-libraries | Adding the Connector/J JAR under Referenced Libraries in Visual Studio Code | 6.4 Compile and run a JDBC program |

These screens appear only when the installer runs on Windows (and in Visual Studio Code with a JDK installed), so they could not be captured for the website. The screenshots of the MySQL and Connector/J download pages and of the MySQL client are real captures; all other screenshots on the setup page are taken from Chapter 1 of the book (Figs. 1.5–1.40).
