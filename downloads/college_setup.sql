-- college_setup.sql : database used by the JDBC practicals
-- Run in the MySQL client:  mysql -u root -p < college_setup.sql
CREATE DATABASE IF NOT EXISTS college;
USE college;

DROP TABLE IF EXISTS student;
CREATE TABLE student (
    rollno INT PRIMARY KEY,
    name   VARCHAR(30),
    course VARCHAR(10),
    marks  INT
);

INSERT INTO student VALUES (101, 'Harpreet Gill', 'BCA', 78);
INSERT INTO student VALUES (102, 'Simran Kaur',   'BCA', 85);
INSERT INTO student VALUES (103, 'Aman Singh',    'BBA', 64);
INSERT INTO student VALUES (104, 'Manpreet Kaur', 'BCA', 91);
INSERT INTO student VALUES (105, 'Rohit Sharma',  'BBA', 58);

SELECT * FROM student;
