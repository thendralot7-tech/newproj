-- Quiz Management System Database Schema
CREATE DATABASE IF NOT EXISTS `quiz_system` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE `quiz_system`;

-- 1. Admins Table
CREATE TABLE IF NOT EXISTS `admins` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(100) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Students Table
CREATE TABLE IF NOT EXISTS `students` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `student_name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(100) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `department` VARCHAR(100) NOT NULL,
  `year` INT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Quizzes Table
CREATE TABLE IF NOT EXISTS `quizzes` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `quiz_title` VARCHAR(150) NOT NULL,
  `description` TEXT,
  `time_limit` INT NOT NULL DEFAULT 30, -- in minutes
  `created_by` INT NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `is_published` TINYINT DEFAULT 0,
  FOREIGN KEY (`created_by`) REFERENCES `admins`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Questions Table
CREATE TABLE IF NOT EXISTS `questions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `quiz_id` INT NOT NULL,
  `question` TEXT NOT NULL,
  `option_a` TEXT NOT NULL,
  `option_b` TEXT NOT NULL,
  `option_c` TEXT NOT NULL,
  `option_d` TEXT NOT NULL,
  `correct_answer` CHAR(1) NOT NULL, -- 'A', 'B', 'C', 'D'
  FOREIGN KEY (`quiz_id`) REFERENCES `quizzes`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. Results Table
CREATE TABLE IF NOT EXISTS `results` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `student_id` INT NOT NULL,
  `quiz_id` INT NOT NULL,
  `score` DECIMAL(5,2) NOT NULL,
  `total_questions` INT NOT NULL,
  `correct_answers` INT NOT NULL,
  `submitted_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`quiz_id`) REFERENCES `quizzes`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Insert Sample Data
-- Admin password is 'admin123' (hashed using bcrypt)
INSERT INTO `admins` (`id`, `name`, `email`, `password`) VALUES
(1, 'System Admin', 'admin@quiz.com', '$2y$10$wE1V2/c34X6H8fD263UleusT8P4Gz.e29d.cW86nQ4YpP6tFp8Ynq')
ON DUPLICATE KEY UPDATE `email`=`email`;

-- Students passwords are 'student123' (hashed using bcrypt)
INSERT INTO `students` (`id`, `student_name`, `email`, `password`, `department`, `year`) VALUES
(1, 'Alice Smith', 'alice@student.com', '$2y$10$6Rz3G7Gg46D7o8H263UleusT8P4Gz.e29d.cW86nQ4YpP6tFp8Ynq', 'Computer Science', 3),
(2, 'Bob Jones', 'bob@student.com', '$2y$10$6Rz3G7Gg46D7o8H263UleusT8P4Gz.e29d.cW86nQ4YpP6tFp8Ynq', 'Information Technology', 2)
ON DUPLICATE KEY UPDATE `email`=`email`;

-- Sample Quizzes
INSERT INTO `quizzes` (`id`, `quiz_title`, `description`, `time_limit`, `created_by`, `is_published`) VALUES
(1, 'Web Development Basics', 'A basic quiz covering HTML, CSS, and simple JavaScript concepts.', 10, 1, 1),
(2, 'Database Systems 101', 'Test your knowledge about relational databases, normalization, and SQL statements.', 15, 1, 1)
ON DUPLICATE KEY UPDATE `quiz_title`=`quiz_title`;

-- Sample Questions for Quiz 1 (Web Development)
INSERT INTO `questions` (`id`, `quiz_id`, `question`, `option_a`, `option_b`, `option_c`, `option_d`, `correct_answer`) VALUES
(1, 1, 'What does HTML stand for?', 'Hyper Text Markup Language', 'High Text Markup Language', 'Hyper Tabular Markup Language', 'None of the above', 'A'),
(2, 1, 'Which CSS property controls the text size?', 'font-style', 'text-size', 'font-size', 'text-style', 'C'),
(3, 1, 'Which HTML element is used to define internal style sheets?', '<style>', '<css>', '<script>', '<link>', 'A')
ON DUPLICATE KEY UPDATE `question`=`question`;

-- Sample Questions for Quiz 2 (Database Systems)
INSERT INTO `questions` (`id`, `quiz_id`, `question`, `option_a`, `option_b`, `option_c`, `option_d`, `correct_answer`) VALUES
(4, 2, 'What does SQL stand for?', 'Structured Question Language', 'Structured Query Language', 'Strong Query Language', 'Sequential Query Language', 'B'),
(5, 2, 'Which SQL statement is used to extract data from a database?', 'GET', 'EXTRACT', 'OPEN', 'SELECT', 'D')
ON DUPLICATE KEY UPDATE `question`=`question`;

-- Sample Results
INSERT INTO `results` (`id`, `student_id`, `quiz_id`, `score`, `total_questions`, `correct_answers`) VALUES
(1, 1, 1, 100.00, 3, 3),
(2, 2, 1, 66.67, 3, 2)
ON DUPLICATE KEY UPDATE `score`=`score`;
