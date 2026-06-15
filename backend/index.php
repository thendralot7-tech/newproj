<?php
// backend/index.php

// 1. CORS Headers
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Content-Type: application/json");

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// 2. Include Configuration & Helpers
require_once __DIR__ . '/config/db.php';
require_once __DIR__ . '/helpers/jwt.php';

// Helper to get request body inputs
$input = json_decode(file_get_contents('php://input'), true) ?? [];

// Helper functions for Auth & Token Verification
function getAuthUser() {
    $headers = getallheaders();
    $authHeader = isset($headers['Authorization']) ? $headers['Authorization'] : '';
    if (empty($authHeader) && isset($_SERVER['HTTP_AUTHORIZATION'])) {
        $authHeader = $_SERVER['HTTP_AUTHORIZATION'];
    }
    
    if (empty($authHeader)) {
        return null;
    }
    
    if (preg_match('/Bearer\s(\S+)/', $authHeader, $matches)) {
        $token = $matches[1];
        return JWT::decode($token);
    }
    return null;
}

function requireAuth($allowedRoles = []) {
    $user = getAuthUser();
    if (!$user) {
        http_response_code(401);
        echo json_encode(['error' => 'Unauthorized access. Please log in.']);
        exit;
    }
    if (!empty($allowedRoles) && !in_array($user['role'], $allowedRoles)) {
        http_response_code(403);
        echo json_encode(['error' => 'Forbidden access for your role.']);
        exit;
    }
    return $user;
}

// 3. Routing
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$method = $_SERVER['REQUEST_METHOD'];

// Standardize route path by matching the ending part starting with /api/
$apiPath = '';
if (preg_match('/\/api\/(.+)$/', $path, $matches)) {
    $apiPath = 'api/' . $matches[1];
} else {
    $apiPath = ltrim($path, '/');
}

// Global Exception Handler Wrapper
try {
    // -------------------------------------------------------------
    // Route: POST api/auth/login
    // -------------------------------------------------------------
    if ($apiPath === 'api/auth/login' && $method === 'POST') {
        $email = trim($input['email'] ?? '');
        $password = $input['password'] ?? '';
        $role = $input['role'] ?? ''; // 'admin' or 'student'
        
        if (empty($email) || empty($password) || empty($role)) {
            http_response_code(400);
            echo json_encode(['error' => 'Email/ID, password, and role are required.']);
            exit;
        }
        
        if ($role === 'admin') {
            $stmt = $pdo->prepare("SELECT * FROM admins WHERE email = ?");
            $stmt->execute([$email]);
            $user = $stmt->fetch();
            
            if ($user && password_verify($password, $user['password'])) {
                $payload = [
                    'id' => $user['id'],
                    'name' => $user['name'],
                    'email' => $user['email'],
                    'role' => 'admin'
                ];
                $token = JWT::encode($payload);
                echo json_encode([
                    'message' => 'Login successful',
                    'token' => $token,
                    'user' => $payload
                ]);
                exit;
            }
        } else if ($role === 'student') {
            // Can login using email
            $stmt = $pdo->prepare("SELECT * FROM students WHERE email = ?");
            $stmt->execute([$email]);
            $user = $stmt->fetch();
            
            if ($user && password_verify($password, $user['password'])) {
                $payload = [
                    'id' => $user['id'],
                    'name' => $user['student_name'],
                    'email' => $user['email'],
                    'role' => 'student',
                    'department' => $user['department'],
                    'year' => $user['year']
                ];
                $token = JWT::encode($payload);
                echo json_encode([
                    'message' => 'Login successful',
                    'token' => $token,
                    'user' => $payload
                ]);
                exit;
            }
        }
        
        http_response_code(401);
        echo json_encode(['error' => 'Invalid email/password or role.']);
        exit;
    }

    // -------------------------------------------------------------
    // Route: GET api/admin/analytics
    // -------------------------------------------------------------
    if ($apiPath === 'api/admin/analytics' && $method === 'GET') {
        requireAuth(['admin']);
        
        $totalStudents = $pdo->query("SELECT COUNT(*) FROM students")->fetchColumn();
        $totalQuizzes = $pdo->query("SELECT COUNT(*) FROM quizzes")->fetchColumn();
        $completedQuizzes = $pdo->query("SELECT COUNT(*) FROM results")->fetchColumn();
        $avgScore = $pdo->query("SELECT AVG(score) FROM results")->fetchColumn();
        
        echo json_encode([
            'totalStudents' => (int)$totalStudents,
            'totalQuizzes' => (int)$totalQuizzes,
            'completedQuizzes' => (int)$completedQuizzes,
            'avgScore' => $avgScore !== null ? round($avgScore, 2) : 0
        ]);
        exit;
    }

    // -------------------------------------------------------------
    // Route: GET/POST api/admin/students
    // -------------------------------------------------------------
    if ($apiPath === 'api/admin/students') {
        requireAuth(['admin']);
        
        if ($method === 'GET') {
            $search = trim($_GET['search'] ?? '');
            if ($search !== '') {
                $stmt = $pdo->prepare("SELECT id, student_name, email, department, year FROM students WHERE student_name LIKE ? OR email LIKE ? OR department LIKE ? ORDER BY id DESC");
                $stmt->execute(["%$search%", "%$search%", "%$search%"]);
            } else {
                $stmt = $pdo->query("SELECT id, student_name, email, department, year FROM students ORDER BY id DESC");
            }
            $students = $stmt->fetchAll();
            echo json_encode($students);
            exit;
        }
        
        if ($method === 'POST') {
            $name = trim($input['student_name'] ?? '');
            $email = trim($input['email'] ?? '');
            $password = $input['password'] ?? '';
            $department = trim($input['department'] ?? '');
            $year = (int)($input['year'] ?? 1);
            
            if (empty($name) || empty($email) || empty($password) || empty($department)) {
                http_response_code(400);
                echo json_encode(['error' => 'All fields (name, email, password, department, year) are required.']);
                exit;
            }
            
            // Check duplicate email
            $stmt = $pdo->prepare("SELECT COUNT(*) FROM students WHERE email = ?");
            $stmt->execute([$email]);
            if ($stmt->fetchColumn() > 0) {
                http_response_code(400);
                echo json_encode(['error' => 'Email already registered.']);
                exit;
            }
            
            $hashedPass = password_hash($password, PASSWORD_BCRYPT);
            $stmt = $pdo->prepare("INSERT INTO students (student_name, email, password, department, year) VALUES (?, ?, ?, ?, ?)");
            $stmt->execute([$name, $email, $hashedPass, $department, $year]);
            
            echo json_encode(['message' => 'Student added successfully', 'id' => $pdo->lastInsertId()]);
            exit;
        }
    }

    // -------------------------------------------------------------
    // Route: GET/PUT/DELETE api/admin/students/(\d+)
    // -------------------------------------------------------------
    if (preg_match('/^api\/admin\/students\/(\d+)$/', $apiPath, $matches)) {
        requireAuth(['admin']);
        $studentId = $matches[1];
        
        if ($method === 'GET') {
            $stmt = $pdo->prepare("SELECT id, student_name, email, department, year FROM students WHERE id = ?");
            $stmt->execute([$studentId]);
            $student = $stmt->fetch();
            
            if (!$student) {
                http_response_code(404);
                echo json_encode(['error' => 'Student not found']);
                exit;
            }
            
            // Fetch student quiz history
            $stmt = $pdo->prepare("SELECT r.*, q.quiz_title FROM results r JOIN quizzes q ON r.quiz_id = q.id WHERE r.student_id = ? ORDER BY r.submitted_at DESC");
            $stmt->execute([$studentId]);
            $results = $stmt->fetchAll();
            $student['results'] = $results;
            
            echo json_encode($student);
            exit;
        }
        
        if ($method === 'PUT') {
            $name = trim($input['student_name'] ?? '');
            $email = trim($input['email'] ?? '');
            $department = trim($input['department'] ?? '');
            $year = (int)($input['year'] ?? 1);
            $password = $input['password'] ?? '';
            
            if (empty($name) || empty($email) || empty($department)) {
                http_response_code(400);
                echo json_encode(['error' => 'Name, email, and department are required.']);
                exit;
            }
            
            // Check email duplication for other students
            $stmt = $pdo->prepare("SELECT COUNT(*) FROM students WHERE email = ? AND id != ?");
            $stmt->execute([$email, $studentId]);
            if ($stmt->fetchColumn() > 0) {
                http_response_code(400);
                echo json_encode(['error' => 'Email is already used by another student.']);
                exit;
            }
            
            if (!empty($password)) {
                $hashedPass = password_hash($password, PASSWORD_BCRYPT);
                $stmt = $pdo->prepare("UPDATE students SET student_name = ?, email = ?, password = ?, department = ?, year = ? WHERE id = ?");
                $stmt->execute([$name, $email, $hashedPass, $department, $year, $studentId]);
            } else {
                $stmt = $pdo->prepare("UPDATE students SET student_name = ?, email = ?, department = ?, year = ? WHERE id = ?");
                $stmt->execute([$name, $email, $department, $year, $studentId]);
            }
            
            echo json_encode(['message' => 'Student updated successfully']);
            exit;
        }
        
        if ($method === 'DELETE') {
            $stmt = $pdo->prepare("DELETE FROM students WHERE id = ?");
            $stmt->execute([$studentId]);
            echo json_encode(['message' => 'Student deleted successfully']);
            exit;
        }
    }

    // -------------------------------------------------------------
    // Route: GET/POST api/admin/quizzes
    // -------------------------------------------------------------
    if ($apiPath === 'api/admin/quizzes') {
        $admin = requireAuth(['admin']);
        
        if ($method === 'GET') {
            $stmt = $pdo->query("SELECT q.*, (SELECT COUNT(*) FROM questions WHERE quiz_id = q.id) as question_count FROM quizzes q ORDER BY q.id DESC");
            $quizzes = $stmt->fetchAll();
            echo json_encode($quizzes);
            exit;
        }
        
        if ($method === 'POST') {
            $title = trim($input['quiz_title'] ?? '');
            $description = trim($input['description'] ?? '');
            $timeLimit = (int)($input['time_limit'] ?? 30);
            
            if (empty($title)) {
                http_response_code(400);
                echo json_encode(['error' => 'Quiz title is required.']);
                exit;
            }
            
            $stmt = $pdo->prepare("INSERT INTO quizzes (quiz_title, description, time_limit, created_by, is_published) VALUES (?, ?, ?, ?, 0)");
            $stmt->execute([$title, $description, $timeLimit, $admin['id']]);
            
            echo json_encode(['message' => 'Quiz created successfully', 'id' => $pdo->lastInsertId()]);
            exit;
        }
    }

    // -------------------------------------------------------------
    // Route: GET/PUT/DELETE api/admin/quizzes/(\d+)
    // -------------------------------------------------------------
    if (preg_match('/^api\/admin\/quizzes\/(\d+)$/', $apiPath, $matches)) {
        requireAuth(['admin']);
        $quizId = $matches[1];
        
        if ($method === 'GET') {
            $stmt = $pdo->prepare("SELECT * FROM quizzes WHERE id = ?");
            $stmt->execute([$quizId]);
            $quiz = $stmt->fetch();
            
            if (!$quiz) {
                http_response_code(404);
                echo json_encode(['error' => 'Quiz not found']);
                exit;
            }
            
            // Get questions
            $stmt = $pdo->prepare("SELECT * FROM questions WHERE quiz_id = ?");
            $stmt->execute([$quizId]);
            $quiz['questions'] = $stmt->fetchAll();
            
            echo json_encode($quiz);
            exit;
        }
        
        if ($method === 'PUT') {
            $title = trim($input['quiz_title'] ?? '');
            $description = trim($input['description'] ?? '');
            $timeLimit = (int)($input['time_limit'] ?? 30);
            
            if (empty($title)) {
                http_response_code(400);
                echo json_encode(['error' => 'Quiz title is required.']);
                exit;
            }
            
            $stmt = $pdo->prepare("UPDATE quizzes SET quiz_title = ?, description = ?, time_limit = ? WHERE id = ?");
            $stmt->execute([$title, $description, $timeLimit, $quizId]);
            
            echo json_encode(['message' => 'Quiz updated successfully']);
            exit;
        }
        
        if ($method === 'DELETE') {
            $stmt = $pdo->prepare("DELETE FROM quizzes WHERE id = ?");
            $stmt->execute([$quizId]);
            echo json_encode(['message' => 'Quiz deleted successfully']);
            exit;
        }
    }

    // -------------------------------------------------------------
    // Route: POST api/admin/quizzes/(\d+)/publish
    // -------------------------------------------------------------
    if (preg_match('/^api\/admin\/quizzes\/(\d+)\/publish$/', $apiPath, $matches) && $method === 'POST') {
        requireAuth(['admin']);
        $quizId = $matches[1];
        $isPublished = (int)($input['is_published'] ?? 1);
        
        $stmt = $pdo->prepare("UPDATE quizzes SET is_published = ? WHERE id = ?");
        $stmt->execute([$isPublished, $quizId]);
        
        echo json_encode(['message' => $isPublished ? 'Quiz published' : 'Quiz unpublished']);
        exit;
    }

    // -------------------------------------------------------------
    // Route: POST api/admin/quizzes/(\d+)/questions
    // -------------------------------------------------------------
    if (preg_match('/^api\/admin\/quizzes\/(\d+)\/questions$/', $apiPath, $matches) && $method === 'POST') {
        requireAuth(['admin']);
        $quizId = $matches[1];
        
        $question = trim($input['question'] ?? '');
        $optA = trim($input['option_a'] ?? '');
        $optB = trim($input['option_b'] ?? '');
        $optC = trim($input['option_c'] ?? '');
        $optD = trim($input['option_d'] ?? '');
        $correct = trim($input['correct_answer'] ?? '');
        
        if (empty($question) || empty($optA) || empty($optB) || empty($optC) || empty($optD) || empty($correct)) {
            http_response_code(400);
            echo json_encode(['error' => 'All fields (question, options A-D, and correct answer) are required.']);
            exit;
        }
        
        $stmt = $pdo->prepare("INSERT INTO questions (quiz_id, question, option_a, option_b, option_c, option_d, correct_answer) VALUES (?, ?, ?, ?, ?, ?, ?)");
        $stmt->execute([$quizId, $question, $optA, $optB, $optC, $optD, $correct]);
        
        echo json_encode(['message' => 'Question added successfully', 'id' => $pdo->lastInsertId()]);
        exit;
    }

    // -------------------------------------------------------------
    // Route: PUT/DELETE api/admin/questions/(\d+)
    // -------------------------------------------------------------
    if (preg_match('/^api\/admin\/questions\/(\d+)$/', $apiPath, $matches)) {
        requireAuth(['admin']);
        $questionId = $matches[1];
        
        if ($method === 'PUT') {
            $question = trim($input['question'] ?? '');
            $optA = trim($input['option_a'] ?? '');
            $optB = trim($input['option_b'] ?? '');
            $optC = trim($input['option_c'] ?? '');
            $optD = trim($input['option_d'] ?? '');
            $correct = trim($input['correct_answer'] ?? '');
            
            if (empty($question) || empty($optA) || empty($optB) || empty($optC) || empty($optD) || empty($correct)) {
                http_response_code(400);
                echo json_encode(['error' => 'All fields are required.']);
                exit;
            }
            
            $stmt = $pdo->prepare("UPDATE questions SET question = ?, option_a = ?, option_b = ?, option_c = ?, option_d = ?, correct_answer = ? WHERE id = ?");
            $stmt->execute([$question, $optA, $optB, $optC, $optD, $correct, $questionId]);
            
            echo json_encode(['message' => 'Question updated successfully']);
            exit;
        }
        
        if ($method === 'DELETE') {
            $stmt = $pdo->prepare("DELETE FROM questions WHERE id = ?");
            $stmt->execute([$questionId]);
            echo json_encode(['message' => 'Question deleted successfully']);
            exit;
        }
    }

    // -------------------------------------------------------------
    // Route: GET api/admin/results
    // -------------------------------------------------------------
    if ($apiPath === 'api/admin/results' && $method === 'GET') {
        requireAuth(['admin']);
        
        $stmt = $pdo->query("
            SELECT r.*, s.student_name, s.email as student_email, s.department, q.quiz_title 
            FROM results r 
            JOIN students s ON r.student_id = s.id 
            JOIN quizzes q ON r.quiz_id = q.id 
            ORDER BY r.submitted_at DESC
        ");
        $results = $stmt->fetchAll();
        echo json_encode($results);
        exit;
    }

    // -------------------------------------------------------------
    // Route: PUT api/admin/profile
    // -------------------------------------------------------------
    if ($apiPath === 'api/admin/profile' && $method === 'PUT') {
        $admin = requireAuth(['admin']);
        
        $name = trim($input['name'] ?? '');
        $email = trim($input['email'] ?? '');
        $currentPassword = $input['current_password'] ?? '';
        $newPassword = $input['new_password'] ?? '';
        
        if (empty($name) || empty($email)) {
            http_response_code(400);
            echo json_encode(['error' => 'Name and email are required.']);
            exit;
        }
        
        // Fetch current password
        $stmt = $pdo->prepare("SELECT password FROM admins WHERE id = ?");
        $stmt->execute([$admin['id']]);
        $storedHash = $stmt->fetchColumn();
        
        if (!empty($newPassword)) {
            if (empty($currentPassword) || !password_verify($currentPassword, $storedHash)) {
                http_response_code(400);
                echo json_encode(['error' => 'Current password verification failed.']);
                exit;
            }
            $newHashed = password_hash($newPassword, PASSWORD_BCRYPT);
            $stmt = $pdo->prepare("UPDATE admins SET name = ?, email = ?, password = ? WHERE id = ?");
            $stmt->execute([$name, $email, $newHashed, $admin['id']]);
        } else {
            $stmt = $pdo->prepare("UPDATE admins SET name = ?, email = ? WHERE id = ?");
            $stmt->execute([$name, $email, $admin['id']]);
        }
        
        echo json_encode(['message' => 'Profile updated successfully']);
        exit;
    }

    // -------------------------------------------------------------
    // Route: GET api/student/dashboard
    // -------------------------------------------------------------
    if ($apiPath === 'api/student/dashboard' && $method === 'GET') {
        $student = requireAuth(['student']);
        $studentId = $student['id'];
        
        // Metrics
        $completedCount = $pdo->prepare("SELECT COUNT(*) FROM results WHERE student_id = ?");
        $completedCount->execute([$studentId]);
        $completed = $completedCount->fetchColumn();
        
        $avgScoreQuery = $pdo->prepare("SELECT AVG(score) FROM results WHERE student_id = ?");
        $avgScoreQuery->execute([$studentId]);
        $avgScore = $avgScoreQuery->fetchColumn();
        
        // Count available published quizzes
        $available = $pdo->query("SELECT COUNT(*) FROM quizzes WHERE is_published = 1")->fetchColumn();
        
        // Recent scores
        $recentQuery = $pdo->prepare("
            SELECT r.*, q.quiz_title, q.time_limit 
            FROM results r 
            JOIN quizzes q ON r.quiz_id = q.id 
            WHERE r.student_id = ? 
            ORDER BY r.submitted_at DESC LIMIT 5
        ");
        $recentQuery->execute([$studentId]);
        $recentScores = $recentQuery->fetchAll();
        
        echo json_encode([
            'completed' => (int)$completed,
            'avgScore' => $avgScore !== null ? round($avgScore, 2) : 0,
            'available' => (int)$available,
            'recentScores' => $recentScores
        ]);
        exit;
    }

    // -------------------------------------------------------------
    // Route: GET api/student/quizzes
    // -------------------------------------------------------------
    if ($apiPath === 'api/student/quizzes' && $method === 'GET') {
        $student = requireAuth(['student']);
        $studentId = $student['id'];
        
        // Fetch all published quizzes
        $stmt = $pdo->query("
            SELECT q.*, 
                   (SELECT COUNT(*) FROM questions WHERE quiz_id = q.id) as question_count 
            FROM quizzes q 
            WHERE q.is_published = 1 
            ORDER BY q.id DESC
        ");
        $quizzes = $stmt->fetchAll();
        
        // For each quiz, check if the student has taken it
        foreach ($quizzes as &$q) {
            $check = $pdo->prepare("SELECT score, submitted_at FROM results WHERE student_id = ? AND quiz_id = ?");
            $check->execute([$studentId, $q['id']]);
            $taken = $check->fetch();
            $q['taken'] = $taken ? true : false;
            $q['score'] = $taken ? $taken['score'] : null;
        }
        
        echo json_encode($quizzes);
        exit;
    }

    // -------------------------------------------------------------
    // Route: GET api/student/quizzes/(\d+)
    // -------------------------------------------------------------
    if (preg_match('/^api\/student\/quizzes\/(\d+)$/', $apiPath, $matches) && $method === 'GET') {
        $student = requireAuth(['student']);
        $quizId = $matches[1];
        
        $stmt = $pdo->prepare("SELECT * FROM quizzes WHERE id = ? AND is_published = 1");
        $stmt->execute([$quizId]);
        $quiz = $stmt->fetch();
        
        if (!$quiz) {
            http_response_code(404);
            echo json_encode(['error' => 'Quiz not found or not published']);
            exit;
        }
        
        // Get questions but REMOVE correct answer field for security
        $stmt = $pdo->prepare("SELECT id, quiz_id, question, option_a, option_b, option_c, option_d FROM questions WHERE quiz_id = ?");
        $stmt->execute([$quizId]);
        $quiz['questions'] = $stmt->fetchAll();
        
        echo json_encode($quiz);
        exit;
    }

    // -------------------------------------------------------------
    // Route: POST api/student/quizzes/(\d+)/submit
    // -------------------------------------------------------------
    if (preg_match('/^api\/student\/quizzes\/(\d+)\/submit$/', $apiPath, $matches) && $method === 'POST') {
        $student = requireAuth(['student']);
        $quizId = $matches[1];
        $studentId = $student['id'];
        
        // Check if student has already submitted this quiz
        $stmt = $pdo->prepare("SELECT COUNT(*) FROM results WHERE student_id = ? AND quiz_id = ?");
        $stmt->execute([$studentId, $quizId]);
        if ($stmt->fetchColumn() > 0) {
            http_response_code(400);
            echo json_encode(['error' => 'You have already completed this quiz.']);
            exit;
        }
        
        // Fetch correct answers
        $stmt = $pdo->prepare("SELECT id, correct_answer FROM questions WHERE quiz_id = ?");
        $stmt->execute([$quizId]);
        $questions = $stmt->fetchAll();
        
        if (empty($questions)) {
            http_response_code(400);
            echo json_encode(['error' => 'This quiz has no questions.']);
            exit;
        }
        
        $submittedAnswers = $input['answers'] ?? []; // Map of question_id => answer (e.g. 'A', 'B')
        
        $totalQuestions = count($questions);
        $correctCount = 0;
        $details = [];
        
        foreach ($questions as $q) {
            $qId = $q['id'];
            $correctAns = $q['correct_answer'];
            $submittedAns = isset($submittedAnswers[$qId]) ? strtoupper(trim($submittedAnswers[$qId])) : '';
            
            $isCorrect = ($submittedAns === $correctAns);
            if ($isCorrect) {
                $correctCount++;
            }
            
            $details[$qId] = [
                'correct' => $correctAns,
                'submitted' => $submittedAns,
                'is_correct' => $isCorrect
            ];
        }
        
        $score = ($correctCount / $totalQuestions) * 100;
        
        // Save results
        $stmt = $pdo->prepare("INSERT INTO results (student_id, quiz_id, score, total_questions, correct_answers) VALUES (?, ?, ?, ?, ?)");
        $stmt->execute([$studentId, $quizId, $score, $totalQuestions, $correctCount]);
        
        echo json_encode([
            'message' => 'Quiz submitted successfully',
            'score' => round($score, 2),
            'total_questions' => $totalQuestions,
            'correct_answers' => $correctCount,
            'details' => $details
        ]);
        exit;
    }

    // -------------------------------------------------------------
    // Route: GET api/student/results
    // -------------------------------------------------------------
    if ($apiPath === 'api/student/results' && $method === 'GET') {
        $student = requireAuth(['student']);
        
        $stmt = $pdo->prepare("
            SELECT r.*, q.quiz_title, q.description 
            FROM results r 
            JOIN quizzes q ON r.quiz_id = q.id 
            WHERE r.student_id = ? 
            ORDER BY r.submitted_at DESC
        ");
        $stmt->execute([$student['id']]);
        $results = $stmt->fetchAll();
        echo json_encode($results);
        exit;
    }

    // -------------------------------------------------------------
    // Route: PUT api/student/profile
    // -------------------------------------------------------------
    if ($apiPath === 'api/student/profile' && $method === 'PUT') {
        $student = requireAuth(['student']);
        
        $name = trim($input['student_name'] ?? '');
        $email = trim($input['email'] ?? '');
        $department = trim($input['department'] ?? '');
        $year = (int)($input['year'] ?? 1);
        $currentPassword = $input['current_password'] ?? '';
        $newPassword = $input['new_password'] ?? '';
        
        if (empty($name) || empty($email) || empty($department)) {
            http_response_code(400);
            echo json_encode(['error' => 'Name, email, and department are required.']);
            exit;
        }
        
        // Check email duplication
        $stmt = $pdo->prepare("SELECT COUNT(*) FROM students WHERE email = ? AND id != ?");
        $stmt->execute([$email, $student['id']]);
        if ($stmt->fetchColumn() > 0) {
            http_response_code(400);
            echo json_encode(['error' => 'Email is already used by another account.']);
            exit;
        }
        
        // Fetch current password
        $stmt = $pdo->prepare("SELECT password FROM students WHERE id = ?");
        $stmt->execute([$student['id']]);
        $storedHash = $stmt->fetchColumn();
        
        if (!empty($newPassword)) {
            if (empty($currentPassword) || !password_verify($currentPassword, $storedHash)) {
                http_response_code(400);
                echo json_encode(['error' => 'Current password verification failed.']);
                exit;
            }
            $newHashed = password_hash($newPassword, PASSWORD_BCRYPT);
            $stmt = $pdo->prepare("UPDATE students SET student_name = ?, email = ?, password = ?, department = ?, year = ? WHERE id = ?");
            $stmt->execute([$name, $email, $newHashed, $department, $year, $student['id']]);
        } else {
            $stmt = $pdo->prepare("UPDATE students SET student_name = ?, email = ?, department = ?, year = ? WHERE id = ?");
            $stmt->execute([$name, $email, $department, $year, $student['id']]);
        }
        
        echo json_encode(['message' => 'Profile updated successfully']);
        exit;
    }

    // -------------------------------------------------------------
    // Route not found
    // -------------------------------------------------------------
    http_response_code(404);
    echo json_encode(['error' => 'API endpoint not found: ' . $method . ' ' . $apiPath]);
    exit;

} catch (\PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error occurred: ' . $e->getMessage()]);
    exit;
} catch (\Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'An unexpected server error occurred: ' . $e->getMessage()]);
    exit;
}
