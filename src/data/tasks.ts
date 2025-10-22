export type TaskCategory = "On Page SEO" | "GMB SEO" | "Off Page SEO" | "Social Media" | "Content Writing";

export interface Task {
  id: number;
  task: string;
  description: string;
  estimatedDuration: number | string;
  status: "Completed" | "In-progress" | "In Review" | "Not Started";
  assignedTo?: string;
  comments?: string;
  category: TaskCategory;
}

export const tasks: Task[] = [
  // On Page SEO Tasks
  {
    id: 1,
    task: "Identify Key Competitors",
    description: "Identify the main competitors in the client's industry to establish a baseline for strategy.",
    estimatedDuration: 2,
    status: "Completed",
    assignedTo: "Sarah Chen",
    category: "On Page SEO"
  },
  {
    id: 2,
    task: "Analyze Competitor Keyword Strategies",
    description: "Review competitors' keyword usage and content strategies to inform initial keyword selection.",
    estimatedDuration: 2,
    status: "Completed",
    assignedTo: "Michael Torres",
    category: "On Page SEO"
  },
  {
    id: 3,
    task: "Keyword & Topic Mapping",
    description: "Identify and align target keywords with relevant topics to ensure content matches user intent and search demand.",
    estimatedDuration: 2,
    status: "Completed",
    assignedTo: "Sarah Chen",
    category: "On Page SEO"
  },
  {
    id: 4,
    task: "Entity Optimization",
    description: "Enhance content by incorporating recognized entities (brands, locations, services) to improve relevance and semantic clarity.",
    estimatedDuration: 2,
    status: "Completed",
    assignedTo: "Emma Rodriguez",
    category: "On Page SEO"
  },
  {
    id: 5,
    task: "Research & Finalize Keywords",
    description: "Select and finalize the list of target keywords based on analysis.",
    estimatedDuration: 2,
    status: "In-progress",
    assignedTo: "Michael Torres",
    category: "On Page SEO"
  },
  {
    id: 6,
    task: "On-Page Semantic Setup",
    description: "Structure content with proper headings, schema markup, and internal linking to improve contextual understanding and SEO performance.",
    estimatedDuration: 3,
    status: "In-progress",
    assignedTo: "David Kim",
    category: "On Page SEO"
  },
  {
    id: 7,
    task: "Optimize Title Tags",
    description: "Create optimized title tags for key pages with the selected keywords from the mapping sheet.",
    estimatedDuration: 2,
    status: "In-progress",
    assignedTo: "Sarah Chen",
    category: "On Page SEO"
  },
  {
    id: 8,
    task: "Optimize Meta Descriptions",
    description: "Create optimized meta descriptions for key pages with the selected keywords from the mapping sheet.",
    estimatedDuration: 2,
    status: "Not Started",
    category: "On Page SEO"
  },
  {
    id: 9,
    task: "Optimize Image Alt Text",
    description: "Draft optimized alt text for all images on key pages to enhance accessibility and SEO.",
    estimatedDuration: 2,
    status: "Completed",
    assignedTo: "Emma Rodriguez",
    category: "On Page SEO"
  },
  {
    id: 10,
    task: "Create Plagiarism-Free Content",
    description: "Develop and optimize plagiarism-free, keyword-rich content for all website pages to ensure SEO-friendliness.",
    estimatedDuration: 3,
    status: "Completed",
    assignedTo: "Michael Torres",
    category: "On Page SEO"
  },
  {
    id: 11,
    task: "Implement Canonical Tags",
    description: "Implement canonical tags to avoid duplicate content issues and ensure search engines index the preferred pages.",
    estimatedDuration: 1,
    status: "Completed",
    assignedTo: "David Kim",
    category: "On Page SEO"
  },
  {
    id: 12,
    task: "Establish Internal Linking",
    description: "Set up internal linking for key pages, ensuring no broken links from the start.",
    estimatedDuration: 2,
    status: "Not Started",
    assignedTo: "Sarah Chen",
    category: "On Page SEO"
  },
  {
    id: 13,
    task: "Generate Sitemap with Yoast",
    description: "Automate sitemap generation using the Yoast SEO plugin for the new site.",
    estimatedDuration: 1,
    status: "In-progress",
    assignedTo: "David Kim",
    category: "On Page SEO"
  },
  {
    id: 14,
    task: "Submit Sitemap to Google Search Console",
    description: "Submit the generated sitemap to Google Search Console for initial indexing.",
    estimatedDuration: 1,
    status: "Not Started",
    category: "On Page SEO"
  },
  {
    id: 15,
    task: "Initial Technical SEO Audit",
    description: "Conduct a comprehensive technical SEO audit to identify and address potential issues.",
    estimatedDuration: 2,
    status: "Completed",
    assignedTo: "Michael Torres",
    category: "On Page SEO"
  },
  {
    id: 16,
    task: "Optimize Page Load Speed",
    description: "Improve website loading times through image optimization, code minification, and caching strategies.",
    estimatedDuration: 3,
    status: "In-progress",
    assignedTo: "David Kim",
    category: "On Page SEO"
  },
  {
    id: 17,
    task: "Mobile Responsiveness Check",
    description: "Ensure all pages are fully responsive and provide optimal user experience on mobile devices.",
    estimatedDuration: 2,
    status: "Completed",
    assignedTo: "Emma Rodriguez",
    category: "On Page SEO"
  },
  {
    id: 18,
    task: "Set Up Google Analytics",
    description: "Install and configure Google Analytics for tracking website performance and user behavior.",
    estimatedDuration: 1,
    status: "Not Started",
    assignedTo: "Michael Torres",
    category: "On Page SEO"
  },
  {
    id: 19,
    task: "Configure Google Tag Manager",
    description: "Set up Google Tag Manager for easier management of tracking codes and marketing tags.",
    estimatedDuration: 1,
    status: "Not Started",
    category: "On Page SEO"
  },
  {
    id: 20,
    task: "Create Content Calendar",
    description: "Develop a strategic content calendar aligned with SEO goals and target audience interests.",
    estimatedDuration: 2,
    status: "In-progress",
    assignedTo: "Sarah Chen",
    category: "On Page SEO"
  },
  
  // GMB SEO Tasks
  {
    id: 21,
    task: "Create and Verify GMB Profile",
    description: "Set up a new Google My Business profile and verify ownership via postcard, phone, or email.",
    estimatedDuration: 2,
    status: "Not Started",
    category: "GMB SEO"
  },
  {
    id: 22,
    task: "Input Profile Information",
    description: "Ensure all business information (name, address, phone number, website URL) is accurate and up-to-date during initial setup.",
    estimatedDuration: 1,
    status: "Not Started",
    category: "GMB SEO"
  },
  {
    id: 23,
    task: "Research Local Keywords",
    description: "Identify and analyze relevant local keywords to improve local search visibility.",
    estimatedDuration: 2,
    status: "Not Started",
    category: "GMB SEO"
  },
  {
    id: 24,
    task: "Analyze Local Competitors",
    description: "Research and analyze local competitors' GMB strategies to identify opportunities and areas for improvement.",
    estimatedDuration: 2,
    status: "Not Started",
    category: "GMB SEO"
  },
  {
    id: 25,
    task: "Optimize Business Description",
    description: "Review and enhance the business description with relevant keywords, focusing on key services and unique selling points.",
    estimatedDuration: 2,
    status: "Not Started",
    category: "GMB SEO"
  },
  {
    id: 26,
    task: "Update Business Hours",
    description: "Confirm that business hours are correct, including special hours for holidays or events.",
    estimatedDuration: 1,
    status: "Not Started",
    category: "GMB SEO"
  },
  {
    id: 27,
    task: "Select Business Categories",
    description: "Review and update the primary and secondary business categories to ensure they accurately reflect the services offered.",
    estimatedDuration: 1,
    status: "Not Started",
    category: "GMB SEO"
  },
  {
    id: 28,
    task: "Add High-Quality Photos",
    description: "Upload new, high-resolution photos of the business, including interior, exterior, products, and team members.",
    estimatedDuration: 2,
    status: "Not Started",
    category: "GMB SEO"
  },
  {
    id: 29,
    task: "Set Up Review Management Process",
    description: "Set up a process to regularly monitor and respond to customer reviews, thanking them for positive feedback and addressing any concerns in negative reviews.",
    estimatedDuration: 2,
    status: "Not Started",
    category: "GMB SEO"
  },
  {
    id: 30,
    task: "Create GMB Posts (Initial)",
    description: "Use the GMB 'Posts' feature to share initial updates, promotions, events, or news about the business.",
    estimatedDuration: 2,
    status: "Not Started",
    category: "GMB SEO"
  },
  {
    id: 31,
    task: "Add Business Attributes",
    description: "Review and add relevant business attributes, such as 'wheelchair accessible' or 'family-friendly'.",
    estimatedDuration: 1,
    status: "Not Started",
    category: "GMB SEO"
  },
  {
    id: 32,
    task: "Enable Messaging Feature",
    description: "Ensure the messaging feature is enabled for customer inquiries, and set up a process to monitor and respond to messages.",
    estimatedDuration: 1,
    status: "Not Started",
    category: "GMB SEO"
  },
  {
    id: 33,
    task: "Add and Optimize FAQs (Initial)",
    description: "Add and update a Frequently Asked Questions (FAQs) section on the GMB profile, addressing common customer queries with clear and informative answers.",
    estimatedDuration: 2,
    status: "Not Started",
    category: "GMB SEO"
  },
  {
    id: 34,
    task: "Monitor GMB Insights",
    description: "Set up and check GMB Insights to analyze customer interactions, search queries, and profile performance from launch.",
    estimatedDuration: "ongoing",
    status: "Not Started",
    category: "GMB SEO"
  },
  {
    id: 35,
    task: "Optimize for Local Keywords",
    description: "Incorporate relevant local keywords into the GMB profile and posts to improve visibility in local searches.",
    estimatedDuration: 2,
    status: "Not Started",
    category: "GMB SEO"
  },
  {
    id: 36,
    task: "Build Citations",
    description: "Begin creating and managing citations to ensure that the business information is consistently listed across all relevant online directories.",
    estimatedDuration: 3,
    status: "Not Started",
    category: "GMB SEO"
  },
  {
    id: 37,
    task: "Integrate GMB with Analytics",
    description: "Link GMB to Google Analytics and Search Console for comprehensive local tracking and insights.",
    estimatedDuration: 1,
    status: "Not Started",
    category: "GMB SEO"
  }
];
