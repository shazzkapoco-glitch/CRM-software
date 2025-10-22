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
  createdDate?: string;
  dueDate?: string;
  starred?: boolean;
  createdAt?: string; // Pakistan time timestamp
  completedAt?: string; // Pakistan time timestamp
  client_id?: number; // Client ID from database
}

export interface Client {
  id: string;
  name: string;
  logo?: string;
  tasks: Task[];
  categories?: string[];
  looker_studio_url?: string | null;
}

const napolloTasks: Task[] = [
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
  }
];

const omnibioticsTasks: Task[] = [
  // On Page SEO Tasks for Omnibiotics
  {
    id: 101,
    task: "Healthcare Industry Competitor Analysis",
    description: "Analyze top pharmaceutical and biotechnology competitors to identify SEO opportunities and market positioning.",
    estimatedDuration: 3,
    status: "Completed",
    assignedTo: "Dr. Lisa Wang",
    category: "On Page SEO"
  },
  {
    id: 102,
    task: "Medical Keyword Research",
    description: "Research and compile medical and pharmaceutical keywords relevant to Omnibiotics' product portfolio.",
    estimatedDuration: 3,
    status: "Completed",
    assignedTo: "James Mitchell",
    category: "On Page SEO"
  },
  {
    id: 103,
    task: "Regulatory Compliance Content Review",
    description: "Ensure all website content meets FDA and medical advertising compliance requirements.",
    estimatedDuration: 4,
    status: "In-progress",
    assignedTo: "Dr. Lisa Wang",
    category: "On Page SEO"
  },
  {
    id: 104,
    task: "Medical Schema Markup Implementation",
    description: "Implement specialized schema markup for medical products, research papers, and clinical trials.",
    estimatedDuration: 3,
    status: "In-progress",
    assignedTo: "Alex Thompson",
    category: "On Page SEO"
  },
  {
    id: 105,
    task: "Scientific Publication Integration",
    description: "Optimize content integration with peer-reviewed scientific publications and research data.",
    estimatedDuration: 2,
    status: "Not Started",
    category: "On Page SEO"
  },
  {
    id: 106,
    task: "Healthcare Professional Portal Optimization",
    description: "Optimize the healthcare professional portal for medical practitioners and researchers.",
    estimatedDuration: 3,
    status: "In Review",
    assignedTo: "James Mitchell",
    category: "On Page SEO"
  },
  {
    id: 107,
    task: "Patient Information Page Optimization",
    description: "Create and optimize patient-friendly information pages while maintaining medical accuracy.",
    estimatedDuration: 4,
    status: "Not Started",
    category: "On Page SEO"
  },
  {
    id: 108,
    task: "Clinical Trial Data Presentation",
    description: "Optimize presentation of clinical trial data and research findings for better search visibility.",
    estimatedDuration: 3,
    status: "Completed",
    assignedTo: "Dr. Lisa Wang",
    category: "On Page SEO"
  },

  // GMB SEO Tasks for Omnibiotics
  {
    id: 109,
    task: "Medical Facility GMB Setup",
    description: "Set up and verify Google My Business profiles for all Omnibiotics research facilities and offices.",
    estimatedDuration: 2,
    status: "Completed",
    assignedTo: "Maria Santos",
    category: "GMB SEO"
  },
  {
    id: 110,
    task: "Healthcare Category Optimization",
    description: "Optimize business categories for pharmaceutical research and biotechnology services.",
    estimatedDuration: 1,
    status: "In-progress",
    assignedTo: "Maria Santos",
    category: "GMB SEO"
  },
  {
    id: 111,
    task: "Medical Professional Photos",
    description: "Capture and upload professional photos of research facilities, laboratories, and team members.",
    estimatedDuration: 3,
    status: "Not Started",
    category: "GMB SEO"
  },

  // Social Media Tasks for Omnibiotics
  {
    id: 112,
    task: "LinkedIn Medical Professional Network",
    description: "Build and engage with medical professional networks on LinkedIn for B2B pharmaceutical marketing.",
    estimatedDuration: "ongoing",
    status: "In-progress",
    assignedTo: "Sophie Chen",
    category: "Social Media"
  },
  {
    id: 113,
    task: "Medical Conference Coverage",
    description: "Create social media content covering medical conferences and pharmaceutical industry events.",
    estimatedDuration: 2,
    status: "Not Started",
    category: "Social Media"
  },
  {
    id: 114,
    task: "Research Publication Announcements",
    description: "Develop social media strategy for announcing new research publications and clinical trial results.",
    estimatedDuration: 2,
    status: "In Review",
    assignedTo: "Sophie Chen",
    category: "Social Media"
  },

  // Content Writing Tasks for Omnibiotics
  {
    id: 115,
    task: "Medical Blog Content Strategy",
    description: "Develop comprehensive content strategy for medical and pharmaceutical blog posts.",
    estimatedDuration: 3,
    status: "Completed",
    assignedTo: "Dr. Lisa Wang",
    category: "Content Writing"
  },
  {
    id: 116,
    task: "White Paper Development",
    description: "Create technical white papers on biotechnology innovations and pharmaceutical research.",
    estimatedDuration: 5,
    status: "In-progress",
    assignedTo: "Dr. Lisa Wang",
    category: "Content Writing"
  },
  {
    id: 117,
    task: "Patient Education Materials",
    description: "Develop easy-to-understand patient education materials while maintaining medical accuracy.",
    estimatedDuration: 4,
    status: "Not Started",
    category: "Content Writing"
  }
];

export const clients: Client[] = [
  {
    id: "napollo",
    name: "Napollo",
    tasks: napolloTasks
  },
  {
    id: "omnibiotics", 
    name: "Omnibiotics",
    tasks: omnibioticsTasks
  }
];

export const getClientById = (id: string): Client | undefined => {
  return clients.find(client => client.id === id);
};

export const getClientTasks = (clientId: string): Task[] => {
  const client = getClientById(clientId);
  return client?.tasks || [];
};