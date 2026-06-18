/**
 * Конфигурация анимаций для единообразия (Фаза 1).
 * Используется в Dice, Piece и модалках.
 */
export const ANIMATION = {
  /** Длительность броска кубиков (мс) */
  diceRollDuration: 0.5,
  /** Задержка между двумя кубиками (мс) */
  diceRollStagger: 0.05,
  /** Длительность движения фишки по клеткам (сек) */
  pieceMoveDuration: 0.4,
  /** Easing для движения фишки */
  pieceMoveEasing: [0.25, 0.1, 0.25, 1] as const,
  /** Длительность появления модалки/карточки */
  modalDuration: 0.25,
  /** Easing по умолчанию */
  defaultEasing: [0.4, 0, 0.2, 1] as const,
} as const;
