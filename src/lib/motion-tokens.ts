export const motionTokens = {
  spring: {
    smooth: {
      type: "spring" as const,
      stiffness: 380,
      damping: 30,
      mass: 0.8,
    },
    snappy: {
      type: "spring" as const,
      stiffness: 500,
      damping: 32,
      mass: 0.6,
    },
  },
  stagger: {
    item: 0.04,
  },
};