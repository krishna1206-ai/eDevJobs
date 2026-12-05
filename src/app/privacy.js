import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '../components/ui';
import { colors } from '../theme';

// DRAFT text. eDev must review it (ideally with legal advice) and fill in the
// contact details before publishing. The stores also need it hosted at a public URL.
const SECTIONS = [
  {
    title: 'What we collect',
    body:
      'When you create a profile or apply for a job we collect your name, email address, phone number, ' +
      'LinkedIn or portfolio link, city, the introduction you write, your skills and interests, and the resume file you upload.',
  },
  {
    title: 'Why we collect it',
    body:
      'We use this information only to review your application, contact you about jobs you applied for, ' +
      'and fill in your details automatically the next time you apply.',
  },
  {
    title: 'Who can see it',
    body:
      "Your applications are visible to eDev's recruitment team. We do not sell your personal data or share it " +
      'with advertisers.',
  },
  {
    title: 'How long we keep it',
    body:
      'We keep your data while your profile is active. You can delete it at any time from Profile › Delete my data.',
  },
  {
    title: 'Your rights',
    body:
      'You can view and update your details in the Profile tab, cancel an application from My applications, ' +
      'and delete all your data from Profile › Delete my data. For any other request, contact us at webnovatechnologies902@gmail.com.',
  },
  {
    title: 'Terms of use',
    body:
      'Please provide accurate information in your profile and applications. Submitting an application does not ' +
      'guarantee an interview or a job offer.',
  },
];

export default function Privacy() {
  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: colors.card }}>
      <ScrollView contentContainerStyle={{ padding: 24, gap: 20, paddingBottom: 40 }}>
        <View>
          <AppText style={{ fontSize: 26, fontWeight: '800' }}>Privacy Policy & Terms</AppText>
          <AppText style={{ fontSize: 13, color: colors.muted, marginTop: 6 }}>Last updated: [DATE]</AppText>
        </View>
        {SECTIONS.map((sec) => (
          <View key={sec.title} style={{ gap: 6 }}>
            <AppText style={{ fontSize: 17, fontWeight: '700' }}>{sec.title}</AppText>
            <AppText style={{ fontSize: 15, lineHeight: 23, color: colors.text2 }}>{sec.body}</AppText>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
