const {
  Client,
  GatewayIntentBits,
  Partials,
  EmbedBuilder,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  PermissionsBitField
} = require("discord.js");
require("dotenv").config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction],
});

// إعدادات
const TICKET_ROLE_ID = "ID_Galaxy_RP_Ticket_Team";
const BLACKLIST_ROLE_ID = "ID_BlackListed";
const TICKET_MG_ROLE_ID = "ID_Ticket_MG";
const TICKET_CATEGORY_ID = "ID_Category";

const LOGO_URL = "https://cdn.discordapp.com/attachments/1407427459837722665/1408113949957689478/logo.png";
const BANNER_URL = "https://cdn.discordapp.com/attachments/1407427459837722665/1408113949957689478/logo.png";

// عداد التكتات
let ticketCounter = {
  "استفسارات": 0,
  "شكوى_ادارة": 0,
  "نقل_سيريال": 0,
  "شكوى_خاصة": 0
};

// منع فتح أكثر من تكت
let userTickets = new Map();

// =======================
// تشغيل البوت
// =======================
client.once("ready", () => {
  console.log(`✅ Logged in as ${client.user.tag}`);
  client.user.setPresence({ activities: [{ name: "Galaxy RP Tickets" }], status: "dnd" });
});

// =======================
// أمر (لوحة) لإرسال اللوحة
// =======================
client.on("messageCreate", async (message) => {
  if (!message.guild || message.author.bot) return;

  if (message.content.trim() === "(لوحة)") {
    if (!message.member.roles.cache.has(TICKET_MG_ROLE_ID)) {
      return message.reply("❌ ما عندك صلاحية ترسل لوحة التكت.");
    }

    const embed = new EmbedBuilder()
      .setTitle("Galaxy RP Ticket System")
      .setDescription("مرحبا بك في نظام الشكوى في خادم **Galaxy**\nالرجاء اختيار نوع الشكوى من الأزرار بالأسفل\n**ملاحظة : اختر نوع الشكوى المناسبة لتجنب أي مشاكل مع الإدارة**")
      .setColor("Purple")
      .setThumbnail(LOGO_URL)
      .setImage(BANNER_URL)
      .setFooter({ text: "Galaxy RP Ticket System V2.0" });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("استفسارات").setLabel("استفسارات عامة").setStyle(ButtonStyle.Primary).setEmoji("❓"),
      new ButtonBuilder().setCustomId("شكوى_ادارة").setLabel("شكوى الإدارة").setStyle(ButtonStyle.Danger).setEmoji("⚠️"),
      new ButtonBuilder().setCustomId("نقل_سيريال").setLabel("طلب نقل سيريال").setStyle(ButtonStyle.Success).setEmoji("💻"),
      new ButtonBuilder().setCustomId("شكوى_خاصة").setLabel("شكوى خاصة").setStyle(ButtonStyle.Secondary).setEmoji("🔒")
    );

    return message.channel.send({ embeds: [embed], components: [row] });
  }
});

// =======================
// لما العضو يضغط زر يفتح فورم
// =======================
client.on("interactionCreate", async (interaction) => {
  if (!interaction.isButton()) return;
  const { customId, user, guild } = interaction;

  // منع البلاك ليست
  if (interaction.member.roles.cache.has(BLACKLIST_ROLE_ID)) {
    return interaction.reply({ content: "❌ انت محظور من فتح التكتات.", ephemeral: true });
  }

  // منع فتح تكت آخر
  if (userTickets.has(user.id)) {
    return interaction.reply({ content: "❌ عندك تكت مفتوح لازم تغلقه أول.", ephemeral: true });
  }

  // إذا كان زر من أزرار التكت
  if (["استفسارات", "شكوى_ادارة", "نقل_سيريال", "شكوى_خاصة"].includes(customId)) {
    const modal = new ModalBuilder()
      .setCustomId(`form_${customId}`)
      .setTitle(`📋 ${customId}`);

    // 6 أسئلة
    const q1 = new TextInputBuilder().setCustomId("q1").setLabel("ما هو اسمك داخل السيرفر؟").setStyle(TextInputStyle.Short).setRequired(true);
    const q2 = new TextInputBuilder().setCustomId("q2").setLabel("ما هو الايدي الخاص بك؟").setStyle(TextInputStyle.Short).setRequired(true);
    const q3 = new TextInputBuilder().setCustomId("q3").setLabel("اشرح مشكلتك أو استفسارك باختصار").setStyle(TextInputStyle.Paragraph).setRequired(true);
    const q4 = new TextInputBuilder().setCustomId("q4").setLabel("هل لديك أدلة (رابط/صورة)؟").setStyle(TextInputStyle.Short).setRequired(false);
    const q5 = new TextInputBuilder().setCustomId("q5").setLabel("متى بدأت المشكلة؟").setStyle(TextInputStyle.Short).setRequired(false);
    const q6 = new TextInputBuilder().setCustomId("q6").setLabel("معلومات إضافية").setStyle(TextInputStyle.Paragraph).setRequired(false);

    modal.addComponents(
      new ActionRowBuilder().addComponents(q1),
      new ActionRowBuilder().addComponents(q2),
      new ActionRowBuilder().addComponents(q3),
      new ActionRowBuilder().addComponents(q4),
      new ActionRowBuilder().addComponents(q5),
      new ActionRowBuilder().addComponents(q6)
    );

    await interaction.showModal(modal);
  }
});

// =======================
// استقبال بيانات الفورم وفتح التكت
// =======================
client.on("interactionCreate", async (interaction) => {
  if (!interaction.isModalSubmit()) return;

  const type = interaction.customId.replace("form_", "");
  if (!ticketCounter[type]) return;

  ticketCounter[type]++;

  const guild = interaction.guild;
  const user = interaction.user;

  const channelName = `${type}-${ticketCounter[type]}-${user.username}`;
  const channel = await guild.channels.create({
    name: channelName,
    type: 0,
    parent: TICKET_CATEGORY_ID,
    permissionOverwrites: [
      { id: guild.id, deny: [PermissionsBitField.Flags.ViewChannel] },
      { id: user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] },
      { id: TICKET_ROLE_ID, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] }
    ],
  });

  userTickets.set(user.id, channel.id);

  // اجوبة العضو
  const answers = `
**اسمك داخل السيرفر:** ${interaction.fields.getTextInputValue("q1")}
**ايديك:** ${interaction.fields.getTextInputValue("q2")}
**المشكلة/الاستفسار:** ${interaction.fields.getTextInputValue("q3")}
**الأدلة:** ${interaction.fields.getTextInputValue("q4") || "لا يوجد"}
**بداية المشكلة:** ${interaction.fields.getTextInputValue("q5") || "غير محدد"}
**معلومات إضافية:** ${interaction.fields.getTextInputValue("q6") || "لا يوجد"}
  `;

  const ticketEmbed = new EmbedBuilder()
    .setTitle(`📩 تكت جديد - ${type}`)
    .setDescription(`> ${user} فتح تكت.\n\n${answers}`)
    .setColor("Purple")
    .setThumbnail(LOGO_URL)
    .setImage(BANNER_URL)
    .setFooter({ text: "Galaxy RP Ticket System V2.0" })
    .setTimestamp();

  const closeBtn = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("اغلاق").setLabel("اغلاق التكت").setStyle(ButtonStyle.Danger).setEmoji("🔒")
  );

  await channel.send({ content: `${user}`, embeds: [ticketEmbed], components: [closeBtn] });
  await interaction.reply({ content: `✅ تم فتح التكت: ${channel}`, ephemeral: true });
});

// =======================
// اغلاق التكت
// =======================
client.on("interactionCreate", async (interaction) => {
  if (!interaction.isButton()) return;
  if (interaction.customId !== "اغلاق") return;

  if (!interaction.member.roles.cache.has(TICKET_ROLE_ID)) {
    return interaction.reply({ content: "❌ فقط التيم يقدر يغلق التكت.", ephemeral: true });
  }

  const embed = new EmbedBuilder()
    .setTitle("🔒 Ticket Closed")
    .setDescription("شكراً لتواصلك مع Galaxy RP Ticket System 💜")
    .setColor("Purple")
    .setThumbnail(LOGO_URL)
    .setFooter({ text: "Galaxy RP Ticket System V2.0" });

  await interaction.channel.send({ embeds: [embed] });

  const userId = [...userTickets.entries()].find(([_, ch]) => ch === interaction.channel.id)?.[0];
  if (userId) userTickets.delete(userId);

  setTimeout(() => {
    interaction.channel.delete().catch(() => {});
  }, 3000);
});

client.login(process.env.TOKEN);
