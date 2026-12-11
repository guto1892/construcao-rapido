<?php
// Construção Rápido — autenticação por sessão + CSRF.
// O primeiro usuário cadastrado vira admin. Nenhuma senha em texto claro.
declare(strict_types=1);
function current_user(): ?array {
    if (empty($_SESSION['user_id'])) return null;
    $st = db()->prepare("SELECT id, username, role FROM users WHERE id = ?");
    $st->execute([$_SESSION['user_id']]);
    $row = $st->fetch(PDO::FETCH_ASSOC); return $row ?: null;
}
function require_login(): void {
    if (!current_user()) { header('Location: index.php?p=login'); exit; }
}
function register_user(string $username, string $password): array {
    $username = trim($username);
    if (mb_strlen($username) < 3 || mb_strlen($username) > 40) return ['ok'=>false,'erro'=>'O nome de usuário vai de 3 a 40 caracteres.'];
    if (mb_strlen($password) < 4) return ['ok'=>false,'erro'=>'A senha precisa ter ao menos 4 caracteres.'];
    $pdo = db();
    $ex = $pdo->prepare("SELECT id FROM users WHERE username = ?"); $ex->execute([$username]);
    if ($ex->fetch()) return ['ok'=>false,'erro'=>'Este usuário já existe. Tente entrar ou escolha outro nome.'];
    $count = (int)$pdo->query("SELECT COUNT(*) FROM users")->fetchColumn();
    $role = $count === 0 ? 'admin' : 'user';
    $st = $pdo->prepare("INSERT INTO users (username, password_hash, role, created_at) VALUES (?, ?, ?, ?)");
    $st->execute([$username, password_hash($password, PASSWORD_DEFAULT), $role, date('Y-m-d H:i:s')]);
    $id = (int)$pdo->lastInsertId();
    $_SESSION['user_id']=$id; $_SESSION['username']=$username; session_regenerate_id(true);
    return ['ok'=>true,'id'=>$id,'role'=>$role];
}
function login_attempt(string $username, string $password): bool {
    $st = db()->prepare("SELECT * FROM users WHERE username = ?");
    $st->execute([trim($username)]); $u = $st->fetch(PDO::FETCH_ASSOC);
    if ($u && password_verify($password, $u['password_hash'])) {
        $_SESSION['user_id']=(int)$u['id']; $_SESSION['username']=$u['username'];
        session_regenerate_id(true); return true;
    }
    return false;
}
function logout(): void {
    $_SESSION = [];
    if (ini_get('session.use_cookies')) { $p=session_get_cookie_params(); setcookie(session_name(),'',time()-42000,$p['path'],$p['domain'],$p['secure'],$p['httponly']); }
    session_destroy();
}
function change_password(int $uid, string $new): void {
    db()->prepare("UPDATE users SET password_hash = ? WHERE id = ?")->execute([password_hash($new, PASSWORD_DEFAULT), $uid]);
}
