// How each character moves. A pose is a list of [layers, dx, dy, degrees, pivotX, pivotY, scale]
// applied to the shapes of its sprite, plus 'all': [scaleX, scaleY, lean] for the whole body.
const turn = (layers, deg, x, y) => [layers, 0, 0, deg, x, y];
const move = (layers, dx, dy) => [layers, dx, dy];
const grow = (layers, k, x, y) => [layers, 0, 0, 0, x, y, k];

export const POSE = {
  conelet: {
    b: { parts: [turn([4], 9, -26, -20), turn([5], -9, 26, -20), move([2, 3], 0, -2)] },
    wind: { parts: [turn([4], 38, -26, -20), turn([5], -38, 26, -20), move([2, 3], 0, 5)], all: [1.08, .9, 0] },
    strike: { parts: [turn([4], -22, -26, -20), turn([5], 22, 26, -20), move([2, 3], 0, -20)], all: [.92, 1.08, 0] }
  },
  metermite: {
    b: { parts: [turn([1], 16, -10, -36), turn([2], -16, 10, -36), move([4, 5, 6, 7, 8], 0, -2)] },
    wind: { parts: [turn([1], 34, -10, -36), turn([2], -34, 10, -36), move([4, 5, 6, 7, 8], 0, -8)] },
    strike: { parts: [turn([1], -24, -10, -36), turn([2], 24, 10, -36), move([4, 5, 6, 7, 8], 0, 9), grow([8], 1.8, 0, -55)] }
  },
  hydratoad: {
    b: { all: [1.03, .96, 0] },
    wind: { parts: [grow([6, 7, 8], 1.15, 0, -74)], all: [1.14, .8, 0] },
    strike: { parts: [grow([9, 10], 1.7, 0, -40), move([3, 4], 0, -8)], all: [.94, 1.1, 0] }
  },
  postling: {
    b: { parts: [turn([0], 20, -16, -40), turn([1], -20, 16, -40)] },
    wind: { parts: [turn([0], 38, -16, -40), turn([1], -38, 16, -40)], all: [1, 1.05, -.08] },
    strike: { parts: [turn([0], -26, -16, -40), turn([1], 26, 16, -40)], all: [1, .95, .16] }
  },
  signalynx: {
    b: { parts: [turn([0], 18, 24, -14)] },
    wind: { parts: [turn([0], -30, 24, -14), grow([6], 1.9, 0, -41)], all: [1.08, .9, 0] },
    strike: { parts: [turn([0], 34, 24, -14), move([2, 3, 4, 5], 0, 8), grow([3], 1.4, 0, -70)], all: [1.05, .97, .1] }
  },
  tramipede: {
    b: { all: [1.02, .98, 0] },
    wind: { parts: [grow([5, 6], 1.3, 0, -62)], all: [1.08, .92, -.08] },
    strike: { all: [1.12, .9, .14] }
  },
  bot: {
    b: { all: [1.015, .97, 0] },
    hurt: { all: [.94, 1, -.18] }
  },
  wren: {
    b: { parts: [move([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18], 0, 2.4)] },
    hurt: { parts: [turn([10, 11, 12, 13, 14, 15, 16, 17, 18], -10, 0, -52)], all: [.94, 1, -.18] }
  }
};
