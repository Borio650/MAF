<?php
/**
 * Fonctions métier et requêtes SQL pour MAISON DE GRACE KP
 * Respect strict de l'architecture PDO & requêtes préparées
 */

declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';

/**
 * Récupère les statistiques mensuelles du mercredi (Section 16, 33)
 */
function getMonthlyWednesdayStats(int $month, int $year): array {
    $pdo = getPDO();
    $sql = "SELECT 
                COUNT(*) as count,
                COALESCE(SUM(women), 0) as total_women,
                COALESCE(SUM(men), 0) as total_men,
                COALESCE(SUM(teenagers), 0) as total_teenagers,
                COALESCE(SUM(children), 0) as total_children,
                COALESCE(SUM(total_people), 0) as total_participants,
                COALESCE(SUM(new_people), 0) as total_new_people,
                COALESCE(SUM(accepted_jesus), 0) as total_accepted_jesus,
                COALESCE(SUM(offerings), 0) as total_offerings
            FROM wednesday_reports
            WHERE MONTH(meeting_date) = :month AND YEAR(meeting_date) = :year";
    
    $stmt = $pdo->prepare($sql);
    $stmt->execute([':month' => $month, ':year' => $year]);
    $stats = $stmt->fetch();

    $count = (int)$stats['count'];
    $totalParticipants = (int)$stats['total_participants'];
    $stats['avg_per_meeting'] = $count > 0 ? round($totalParticipants / $count, 1) : 0;
    
    return $stats;
}

/**
 * Récupère les statistiques mensuelles du dimanche / BACINTA (Section 16, 33)
 */
function getMonthlySundayStats(int $month, int $year): array {
    $pdo = getPDO();
    $sql = "SELECT 
                COUNT(*) as count,
                COALESCE(SUM(bacinta_total), 0) as total_bacinta,
                COALESCE(SUM(old_people), 0) as total_old_people,
                COALESCE(SUM(new_people), 0) as total_new_people,
                COALESCE(SUM(total_people), 0) as total_participants
            FROM sunday_reports
            WHERE MONTH(meeting_date) = :month AND YEAR(meeting_date) = :year";
    
    $stmt = $pdo->prepare($sql);
    $stmt->execute([':month' => $month, ':year' => $year]);
    return $stmt->fetch();
}

/**
 * Addition des nouvelles personnes reçues dans le mois (Section 17, 33)
 */
function getMonthlyNewPeople(int $month, int $year): int {
    $pdo = getPDO();
    $sql = "SELECT COALESCE(SUM(new_people), 0) FROM wednesday_reports WHERE MONTH(meeting_date) = :month AND YEAR(meeting_date) = :year";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([':month' => $month, ':year' => $year]);
    return (int)$stmt->fetchColumn();
}

/**
 * Total des offrandes du mois (Section 33)
 */
function getMonthlyOfferings(int $month, int $year): float {
    $pdo = getPDO();
    $sql = "SELECT COALESCE(SUM(offerings), 0) FROM wednesday_reports WHERE MONTH(meeting_date) = :month AND YEAR(meeting_date) = :year";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([':month' => $month, ':year' => $year]);
    return (float)$stmt->fetchColumn();
}

/**
 * Total des acceptations de Jésus (Section 33)
 */
function getMonthlyAcceptedJesus(int $month, int $year): int {
    $pdo = getPDO();
    $sql = "SELECT COALESCE(SUM(accepted_jesus), 0) FROM wednesday_reports WHERE MONTH(meeting_date) = :month AND YEAR(meeting_date) = :year";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([':month' => $month, ':year' => $year]);
    return (int)$stmt->fetchColumn();
}

/**
 * Remarques positives du mois (Section 18, 33)
 */
function getMonthlyPositiveNotes(int $month, int $year): array {
    $pdo = getPDO();
    $sql = "SELECT positive_notes FROM wednesday_reports 
            WHERE MONTH(meeting_date) = :month AND YEAR(meeting_date) = :year AND positive_notes IS NOT NULL AND TRIM(positive_notes) != ''
            ORDER BY meeting_date ASC";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([':month' => $month, ':year' => $year]);
    return $stmt->fetchAll(PDO::FETCH_COLUMN);
}

/**
 * Remarques négatives du mois (Section 18, 33)
 */
function getMonthlyNegativeNotes(int $month, int $year): array {
    $pdo = getPDO();
    $sql = "SELECT negative_notes FROM wednesday_reports 
            WHERE MONTH(meeting_date) = :month AND YEAR(meeting_date) = :year AND negative_notes IS NOT NULL AND TRIM(negative_notes) != ''
            ORDER BY meeting_date ASC";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([':month' => $month, ':year' => $year]);
    return $stmt->fetchAll(PDO::FETCH_COLUMN);
}

/**
 * Points à améliorer du mois (Section 18, 33)
 */
function getMonthlyImprovements(int $month, int $year): array {
    $pdo = getPDO();
    $sql = "SELECT improvements FROM wednesday_reports 
            WHERE MONTH(meeting_date) = :month AND YEAR(meeting_date) = :year AND improvements IS NOT NULL AND TRIM(improvements) != ''
            ORDER BY meeting_date ASC";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([':month' => $month, ':year' => $year]);
    return $stmt->fetchAll(PDO::FETCH_COLUMN);
}

/**
 * Formatage monétaire en FCFA
 */
function formatFCFA(float $amount): string {
    return number_format($amount, 0, ',', ' ') . ' FCFA';
}
