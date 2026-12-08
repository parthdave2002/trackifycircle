export const colors = {
  bg: '#F4F7F6', ink: '#0F1F1D', muted: '#44544F', accent: '#0B7A6B',
  border: '#9DB0AC', card: '#FFFFFF', danger: '#B42318',
  pins: ['#C2410C', '#1D4ED8', '#7E22CE', '#0B7A6B', '#BE185D', '#A16207'],
};
export const pinColor = (id = '') =>
  colors.pins[[...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % colors.pins.length];
