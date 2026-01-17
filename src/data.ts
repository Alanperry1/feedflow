export const MOCK_FEEDBACK = [

  { source: "Discord", content: "Love the new API! Setup was smooth and docs are clear. Got my first Worker deployed in 15 minutes!", author: "dev_enthusiast", daysAgo: 14 },
  { source: "Twitter", content: "Workers are amazing! Response time cut by 60%. Our users notice the difference immediately.", author: "@techstartup", daysAgo: 13 },
  { source: "Email", content: "R2 storage is fantastic. Fast, reliable, and the pricing is transparent. Migrated 2TB seamlessly.", author: "ops@enterprise.com", daysAgo: 12 },
  { source: "Discord", content: "The new Workers analytics dashboard is beautiful and super intuitive! Love the real-time graphs.", author: "analytics_fan", daysAgo: 11 },
  { source: "GitHub Issue", content: "Just wanted to say the Wrangler CLI is incredibly well designed. Makes deployment a breeze!", author: "oss_contributor", daysAgo: 10 },
  { source: "Twitter", content: "Cloudflare's developer experience is top-notch. From docs to dashboard, everything just works.", author: "@devrel_pro", daysAgo: 9 },
  { source: "Support Ticket", content: "Your support team is outstanding! They helped me optimize my Worker and cut costs by 40%.", author: "cto@startup.io", daysAgo: 8 },
  
  { source: "Support Ticket", content: "Dashboard loads slowly but works fine. Not a blocker but could be faster on slower connections.", author: "user1@company.com", daysAgo: 14 },
  { source: "GitHub Issue", content: "Minor tooltip bug in Firefox. Tooltip text is cut off when hovering over analytics metrics.", author: "qa_engineer", daysAgo: 13 },
  { source: "Email", content: "The pricing calculator is helpful but could use more examples for edge cases and complex setups.", author: "finance@corp.com", daysAgo: 12 },
  { source: "Discord", content: "Documentation for D1 is good but examples could be more comprehensive. Would love more real-world use cases.", author: "backend_dev", daysAgo: 11 },
  { source: "Twitter", content: "Workers KV works as expected. Would be nice to have built-in TTL management in the dashboard though.", author: "@clouddev", daysAgo: 10 },
  { source: "Support Ticket", content: "Migration guide from AWS Lambda is decent. A few more side-by-side comparisons would help.", author: "architect@bigco.com", daysAgo: 9 },
  
 
  { source: "GitHub Issue", content: "Getting occasional timeout errors on Worker startup. Happens maybe 1 in 50 deployments.", author: "reliability_eng", daysAgo: 13 },
  { source: "Support Ticket", content: "Local development experience with wrangler dev differs from production. Makes debugging tricky.", author: "fullstack@startup.com", daysAgo: 11 },
  { source: "Discord", content: "The error messages when D1 queries fail are not very helpful. Hard to debug without better logs.", author: "db_admin", daysAgo: 10 },
  

  { source: "Twitter", content: "Customer support is incredible! Solved my complex routing issue in under 10 minutes. Best support ever!", author: "@happy_dev", daysAgo: 6 },
  { source: "Email", content: "R2 performance has been rock solid. Serving millions of images daily with zero issues.", author: "cdn_manager@media.com", daysAgo: 5 },
  { source: "Discord", content: "Just deployed my first AI-powered app with Workers AI. The integration is seamless and fast!", author: "ai_builder", daysAgo: 4 },
  { source: "GitHub Issue", content: "The new Workflows feature is a game-changer for our batch processing. Thanks for shipping this!", author: "data_engineer", daysAgo: 3 },
  { source: "Twitter", content: "Cloudflare's edge network is insane. Our global latency dropped from 800ms to 45ms. Mind blown! 🤯", author: "@performance_geek", daysAgo: 2 },
  { source: "Support Ticket", content: "Migrated from Vercel to Workers and couldn't be happier. Cost is 70% lower and performance is better.", author: "founder@saas.io", daysAgo: 1 },

  { source: "Email", content: "The pricing page doesn't explain worker limits clearly. Had to contact support to understand concurrent execution caps.", author: "sales_eng@newco.io", daysAgo: 6 },
  { source: "Discord", content: "D1 docs examples don't match the actual API in some edge cases. Specifically around transaction handling.", author: "backend_lead", daysAgo: 5 },
  { source: "GitHub Issue", content: "Would be nice to have a staging environment option. Currently testing in production which feels risky.", author: "devops_eng", daysAgo: 4 },
  { source: "Twitter", content: "Workers AI model selection is good but could use better guidance on which models fit which use cases.", author: "@ml_practitioner", daysAgo: 3 },
  { source: "Support Ticket", content: "The dashboard UI is clean but finding specific logs requires too many clicks. Search could be better.", author: "sre@tech.com", daysAgo: 2 },
  { source: "Email", content: "Documentation for rate limiting is scattered across multiple pages. Would help to consolidate it.", author: "api_developer@app.com", daysAgo: 1 },
  

  { source: "Support Ticket", content: "CRITICAL: Dashboard completely broken, takes 30+ seconds to load! Our entire team can't access analytics!", author: "angry_pm@corp.com", daysAgo: 6 },
  { source: "Support Ticket", content: "Dashboard performance is terrible. This is blocking our whole team from monitoring production systems.", author: "sre_lead@startup.io", daysAgo: 5 },
  { source: "GitHub Issue", content: "Getting 502 errors when deploying workers. Tried 5 times, same crash every single time. Production is blocked!", author: "frustrated_dev", daysAgo: 4 },
  { source: "Discord", content: "Is anyone else having dashboard performance issues? It's basically unusable for me. Takes forever to load anything.", author: "discord_user_456", daysAgo: 4 },
  { source: "Support Ticket", content: "D1 documentation is really confusing. Spent 3 hours trying to figure out bindings setup. Examples don't work.", author: "confused_dev@email.com", daysAgo: 3 },
  { source: "Discord", content: "The dashboard is incredibly slow today. All my team members are complaining. Is there an outage?", author: "team_lead_789", daysAgo: 3 },
  { source: "GitHub Issue", content: "Error messages are cryptic. When Workers AI fails, I get zero useful debugging information. Just generic errors.", author: "ml_engineer", daysAgo: 2 },
  { source: "Support Ticket", content: "Getting authentication errors with Workers AI. Documentation doesn't cover API key setup properly at all.", author: "ai_dev@bigcorp.com", daysAgo: 2 },
  { source: "Discord", content: "Dashboard performance is still awful. This has been going on for days now. When will this be fixed?", author: "impatient_user", daysAgo: 2 },
  { source: "GitHub Issue", content: "Deployment failures are happening constantly. Error: 'Internal Server Error' with no details. Can't ship to prod!", author: "release_manager", daysAgo: 1 },
  { source: "Support Ticket", content: "URGENT: Dashboard crash is preventing us from monitoring our Black Friday traffic. This is costing us money!", author: "ecommerce_cto@shop.com", daysAgo: 1 },
  { source: "Twitter", content: "The Cloudflare dashboard has been slow all week. Come on @cloudflare, this is affecting our business operations! 😤", author: "@frustrated_user", daysAgo: 1 },
  { source: "Email", content: "We've had 3 failed deployments today due to 502 errors. Our CI/CD pipeline is completely broken. Need urgent help!", author: "devops_director@enterprise.io", daysAgo: 1 },
  { source: "Discord", content: "Dashboard loading times are unacceptable. 40+ seconds just to view basic metrics. This can't continue.", author: "monitoring_eng", daysAgo: 1 },
  
 
  { source: "GitHub Issue", content: "Workers Durable Objects documentation could use more examples. Current docs are too abstract for beginners.", author: "junior_dev", daysAgo: 7 },
  { source: "Twitter", content: "Shout out to Cloudflare for the best CDN in the market. Been using for 3 years, never disappointed! 💪", author: "@loyal_customer", daysAgo: 7 },
  { source: "Email", content: "The API documentation is comprehensive but the search functionality could be improved. Hard to find specific endpoints.", author: "integration_dev@partner.com", daysAgo: 6 },
  { source: "Support Ticket", content: "Wrangler CLI occasionally hangs during deployment. Have to Ctrl+C and retry. Minor annoyance but happens regularly.", author: "cli_user@dev.com", daysAgo: 5 },
  { source: "Discord", content: "Just hit the free tier limits. Upgrading was seamless and the pricing is very fair. Keep it up!", author: "indie_hacker", daysAgo: 4 },
  { source: "GitHub Issue", content: "TypeScript types for Workers API are incomplete. Some newer features don't have proper type definitions yet.", author: "ts_advocate", daysAgo: 3 },
];