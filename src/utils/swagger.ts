import swaggerJSDoc from 'swagger-jsdoc';

const options: swaggerJSDoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'SM Crockery API',
      version: '1.0.0',
      description:
        'Official RESTful Backend API for SM Crockery — an enterprise e-commerce platform specializing in luxury bone china dinner sets, ceramic tableware, cookware, and dining essentials.',
      contact: {
        name: 'SM Crockery Engineering Team',
        email: 'support@smcrockery.com',
      },
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Local Development Server',
      },
      {
        url: 'https://ais-dev-54ainl52f6ol7igm26vf6v-380500756966.asia-east1.run.app',
        description: 'Cloud Development / Preview Server',
      },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT token retrieved from /api/auth/login to authenticate.',
        },
      },
    },
    tags: [
      { name: 'Authentication', description: 'User registration, login, profile, and password reset flows' },
      { name: 'Products', description: 'Product catalog browsing, searching, and admin inventory management' },
      { name: 'Categories', description: 'Product category classification and hierarchy' },
      { name: 'Cart', description: 'Shopping cart manipulation and server-calculated totals' },
      { name: 'Wishlist', description: 'Customer product bookmarking and wishlist persistence' },
      { name: 'Orders', description: 'Checkout transactions, stock deduction, and status updates' },
      { name: 'Reviews', description: 'Customer product feedback, ratings, and moderation' },
      { name: 'Admin', description: 'Administrative analytics, user management, and moderation' },
    ],
  },
  apis: ['./src/routes/*.ts', './server.ts'],
};

export const swaggerSpec = swaggerJSDoc(options);
