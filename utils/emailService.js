const nodemailer = require("nodemailer");
require("dotenv").config();

// Create a transporter object using SMTP transport
const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST || "smtp.gmail.com",
  port: 587,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
});

// Function to send password reset email
const sendPasswordResetEmail = async (email, otp) => {
  try {
    const mailOptions = {
      from: `"GitForge" <${process.env.MAIL_USER}>`,
      to: email,
      subject: "Password Reset Request",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #415a77;">Password Reset Request</h2>
          <p>You have requested to reset your password. Please use the following OTP to proceed:</p>
          <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; text-align: center; margin: 20px 0;">
            <h1 style="margin: 0; color: #415a77; letter-spacing: 5px; font-size: 2rem;">${otp}</h1>
          </div>
          <p>This OTP is valid for 10 minutes.</p>
          <p>If you didn't request this, please ignore this email or contact support if you have any concerns.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #777; font-size: 0.9em;">This is an automated message, please do not reply.</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error("Error sending email:", error);
    return false;
  }
};

// Function to send password reset confirmation email
const sendPasswordResetConfirmation = async (email) => {
  try {
    const mailOptions = {
      from: `"GitForge" <${process.env.MAIL_USER}>`,
      to: email,
      subject: "Password Reset Successful",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #415a77;">Password Reset Successful</h2>
          <p>Your password has been successfully reset. If you did not make this change, please contact our support team immediately.</p>
          <p>For security reasons, we recommend that you keep your password secure and not share it with anyone.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #777; font-size: 0.9em;">This is an automated message, please do not reply.</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error("Error sending confirmation email:", error);
    return false;
  }
};

const sendWelcomeEmail = async (email, username) => {
  try {
    const mailOptions = {
      from: `"GitForge" <${process.env.MAIL_USER}>`,
      to: email,
      subject: "Welcome to GitForge!",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #415a77;">Welcome to GitForge, ${username}!</h2>
          <p>Thank you for joining our community. Your account has been successfully created.</p>
          <p>Get started by exploring repositories, contributing to projects, and connecting with other developers.</p>
          <div style="margin: 25px 0; text-align: center;">
            <a href="${process.env.FRONTEND_URL || "http://localhost:3000"}" 
               style="background: #415a77; color: white; padding: 12px 24px; 
                      text-decoration: none; border-radius: 5px; font-weight: bold;">
              Start Exploring
            </a>
          </div>
          <p>If you have any questions, feel free to reach out to our support team.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #777; font-size: 0.9em;">This is an automated message, please do not reply.</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error("Error sending welcome email:", error);
    return false;
  }
};

// // Function to send profile update confirmation
// const sendProfileUpdateEmail = async (email, username) => {
//   try {
//     const mailOptions = {
//       from: `"GitForge" <${process.env.MAIL_USER}>`,
//       to: email,
//       subject: "Profile Updated Successfully",
//       html: `
//         <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
//           <h2 style="color: #415a77;">Profile Updated</h2>
//           <p>Hello ${username},</p>
//           <p>Your profile information has been successfully updated.</p>
//           <p>If you did not make these changes, please secure your account immediately by changing your password and contact our support team.</p>
//           <div style="margin: 25px 0; text-align: center;">
//             <a href="${
//               process.env.FRONTEND_URL || "http://localhost:3000"
//             }/profile"
//                style="background: #415a77; color: white; padding: 12px 24px;
//                       text-decoration: none; border-radius: 5px; font-weight: bold;">
//               View Profile
//             </a>
//           </div>
//           <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
//           <p style="color: #777; font-size: 0.9em;">This is an automated message, please do not reply.</p>
//         </div>
//       `,
//     };

//     await transporter.sendMail(mailOptions);
//     return true;
//   } catch (error) {
//     console.error("Error sending profile update email:", error);
//     return false;
//   }
// };

// Function to send account deletion confirmation
const sendAccountDeletionEmail = async (email, username) => {
  try {
    const mailOptions = {
      from: `"GitForge" <${process.env.MAIL_USER}>`,
      to: email,
      subject: "Account Deletion Confirmation",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #f44336;">We're Sorry to See You Go</h2>
          <p>Hello ${username || "there"},</p>
          <p>Your GitForge account has been successfully deleted as per your request.</p>
          <p>We're sorry to see you leave. If this was a mistake or you change your mind, you can create a new account anytime.</p>
          <p>All your data has been permanently removed from our systems in accordance with our privacy policy.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #777; font-size: 0.9em;">This is an automated message, please do not reply.</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error("Error sending account deletion email:", error);
    return false;
  }
};

// Function to send repository creation notification
const sendRepoCreationEmail = async (email, username, repoName, repoId) => {
  try {
    const mailOptions = {
      from: `"ApnaGit" <${process.env.MAIL_USER}>`,
      to: email,
      subject: `Repository Created: ${repoName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #4a90e2;">Repository Created Successfully! 🎉</h2>
          <p>Hello ${username},</p>
          <p>Your new repository <strong>${repoName}</strong> has been successfully created on ApnaGit.</p>
          <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <p style="margin: 0;">Repository Name: <strong>${repoName}</strong></p>
            <p style="margin: 5px 0 0 0;">Repository ID: <code>${repoId}</code></p>
            <p style="margin: 5px 0 0 0;">Created At: ${new Date().toLocaleString()}</p>
          </div>
          <p>You can now start pushing your code and collaborating with others!</p>
          <p>If you didn't create this repository, please secure your account immediately.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #777; font-size: 0.9em;">This is an automated message, please do not reply.</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error("Error sending repository creation email:", error);
    return false;
  }
};

// Function to send repository update notification
const sendRepoUpdateEmail = async (email, username, repoName, changes) => {
  try {
    const changesList = Object.entries(changes)
      .map(([key, value]) => `<li>${key}: <strong>${value}</strong></li>`)
      .join("");

    const mailOptions = {
      from: `"ApnaGit" <${process.env.MAIL_USER}>`,
      to: email,
      subject: `Repository Updated: ${repoName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #4a90e2;">Repository Updated 🔄</h2>
          <p>Hello ${username},</p>
          <p>Your repository <strong>${repoName}</strong> has been successfully updated with the following changes:</p>
          <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <ul style="margin: 0; padding-left: 20px;">
              ${changesList}
            </ul>
            <p style="margin: 10px 0 0 0; font-size: 0.9em; color: #666;">
              Updated at: ${new Date().toLocaleString()}
            </p>
          </div>
          <p>If you didn't make these changes, please secure your account immediately.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #777; font-size: 0.9em;">This is an automated message, please do not reply.</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error("Error sending repository update email:", error);
    return false;
  }
};

// Function to send repository deletion notification
const sendRepoDeletionEmail = async (email, username, repoName) => {
  try {
    const mailOptions = {
      from: `"ApnaGit" <${process.env.MAIL_USER}>`,
      to: email,
      subject: `Repository Deleted: ${repoName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #e74c3c;">Repository Deleted 🗑️</h2>
          <p>Hello ${username},</p>
          <p>Your repository <strong>${repoName}</strong> has been successfully deleted from ApnaGit.</p>
          <div style="background: #fdf0f0; border-left: 4px solid #e74c3c; padding: 15px; margin: 20px 0; border-radius: 0 4px 4px 0;">
            <p style="margin: 0;">Repository Name: <strong>${repoName}</strong></p>
            <p style="margin: 5px 0 0 0;">Deleted At: ${new Date().toLocaleString()}</p>
          </div>
          <p>This action cannot be undone. If you didn't delete this repository, please secure your account immediately.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #777; font-size: 0.9em;">This is an automated message, please do not reply.</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error("Error sending repository deletion email:", error);
    return false;
  }
};

// Function to send issue creation notification
const sendIssueCreationEmail = async (
  email,
  username,
  repoName,
  issueTitle,
  issueId
) => {
  try {
    const mailOptions = {
      from: `"ApnaGit" <${process.env.MAIL_USER}>`,
      to: email,
      subject: `New Issue: ${issueTitle} in ${repoName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #4a90e2;">New Issue Created 🐛</h2>
          <p>Hello ${username},</p>
          <p>A new issue has been created in repository <strong>${repoName}</strong>.</p>
          <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <p style="margin: 0 0 10px 0; font-size: 1.1em; font-weight: bold;">${issueTitle}</p>
            <p style="margin: 0;">Issue ID: <code>${issueId}</code></p>
            <p style="margin: 5px 0 0 0;">Created At: ${new Date().toLocaleString()}</p>
          </div>
          <p>You can view and manage this issue in your repository.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #777; font-size: 0.9em;">This is an automated message, please do not reply.</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error("Error sending issue creation email:", error);
    return false;
  }
};

// Function to send issue deletion notification
const sendIssueDeletionEmail = async (
  email,
  username,
  repoName,
  issueTitle
) => {
  try {
    const mailOptions = {
      from: `"ApnaGit" <${process.env.MAIL_USER}>`,
      to: email,
      subject: `Issue Deleted: ${issueTitle} from ${repoName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #e74c3c;">Issue Deleted 🗑️</h2>
          <p>Hello ${username},</p>
          <p>An issue has been deleted from repository <strong>${repoName}</strong>.</p>
          <div style="background: #fdf0f0; border-left: 4px solid #e74c3c; padding: 15px; margin: 20px 0; border-radius: 0 4px 4px 0;">
            <p style="margin: 0 0 10px 0; font-weight: bold;">${issueTitle}</p>
            <p style="margin: 0;">Deleted At: ${new Date().toLocaleString()}</p>
          </div>
          <p>If you didn't delete this issue, please secure your account immediately.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #777; font-size: 0.9em;">This is an automated message, please do not reply.</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error("Error sending issue deletion email:", error);
    return false;
  }
};

module.exports = {
  sendPasswordResetEmail,
  sendPasswordResetConfirmation,
  sendWelcomeEmail,
  // sendProfileUpdateEmail,
  sendAccountDeletionEmail,
  sendRepoCreationEmail,
  sendRepoUpdateEmail,
  sendRepoDeletionEmail,
  sendIssueCreationEmail,
  sendIssueDeletionEmail,
};
