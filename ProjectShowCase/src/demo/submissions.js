// Demo submissions share the same state transitions as student-uploaded work.
export const demoPendingSubmissions = [
  {
    id: "demo:submission:campus-pulse",
    slug: "campus-pulse",
    title: "Campus Pulse",
    category: "Student Project",
    headline: "A real-time campus event and attendance hub.",
    submittedAt: "2026-03-18T10:00:00.000Z",
    submittedBy: "student@practiceschool.edu",
    submittedByName: "Practice School Student",
    poster:
      "https://lh3.googleusercontent.com/aida/ALJJyrDl5YzAWlYCtPrPIaTCu9VfE3xitcXvE2PqiQw9Rh-PTdcMsWIG-4grSIBW12XbipLj0TqdfsCbdQbII_Y2OuKXIivquespkGwgvRcr9q7PuwiLlgvkn_vdktwhkyUSdsK4DqFu4QbBJQ-_52n45pHydFFc40aDU4rOculW3YKMGeGRZEag0qgbXCgS2jDXAcva1oRbsELAWIXaNMqIYdQ2XyBnWQtRU553ZdEeSz8YnVWSix3c3w",
    clipInfo: "15s Clip · 4.8 MB · 00:14",
    videoInfo: "Main Video · 21.4 MB (< 30 MB)",
    thumbInfo: "Thumbnail · 1.1 MB (16:9)",
    description:
      "Real-time campus event aggregator and club attendance tracker with instant RSVP QR check-ins and cohort calendar sync.",
    github: "https://github.com/practice-school/campus-pulse",
    liveUrl: "https://campuspulse.practiceschool.dev",
    stack: "React, Firebase, Tailwind CSS",
    members: [
      { name: "Practice School Student", email: "student@practiceschool.edu" },
      { name: "Kabir Verma", email: "kabir.verma@gmail.com" },
    ],
    status: "pending",
  },
  {
    id: "demo:submission:code-mentor-ai",
    slug: "code-mentor-ai",
    title: "CodeMentor AI",
    category: "Student Project",
    headline: "Pull request feedback shaped for student teams.",
    submittedAt: "2026-03-17T10:00:00.000Z",
    submittedBy: "ananya.sen@gmail.com",
    submittedByName: "Ananya Sen",
    poster:
      "https://lh3.googleusercontent.com/aida/ALJJyrBJYuDhCqfhMxLMal0r_B_Nfs7LK7Z9NH0EGUX4MCKd3GpqPnWfPCv8VLUXCd0b64XTh_HpUINdnet-vu7pKna9uWEKYj6BFK8Y9HLBfU2ug_nIQ5Ij9r5h6jKSuIQ7JJAvJFrJeV-Gt1ZO0_9UQUZsws8TCI1ORWxELtiV3WtRUvv1lphtXaD7D2DIjFhZ532oh6yYZiuOTsFUDHPBOVOU7mSUGGO8UI3KSY6nXsXA1XDElqCytzw8Vts-KTy4",
    clipInfo: "15s Clip · 5.4 MB · 00:15",
    videoInfo: "Main Video · 26.8 MB (< 30 MB)",
    thumbInfo: "Thumbnail · 1.4 MB (16:9)",
    description:
      "Automated pull-request reviewer for student cohorts that highlights architectural smells, missing edge-case tests, and complexity hotspots.",
    github: "https://github.com/practice-school/codementor-ai",
    liveUrl: "https://codementor.practiceschool.dev",
    stack: "React, Node.js, OpenAI API",
    members: [
      { name: "Ananya Sen", email: "ananya.sen@gmail.com" },
      { name: "Vikram Joshi", email: "vikram.joshi@gmail.com" },
    ],
    status: "pending",
  },
];
