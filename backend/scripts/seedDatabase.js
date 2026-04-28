require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');
const User = require('../models/User');
const Student = require('../models/Student');
const Class = require('../models/Class');
const Attendance = require('../models/Attendance');

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/attendify';

const firstNames = ['Aarav','Priya','Rohit','Sunita','Arjun','Kavya','Vikram','Pooja','Rahul','Ananya','Deepak','Meera','Rajesh','Divya','Suresh','Lakshmi','Anil','Sneha','Manoj','Geeta','Ramesh','Usha','Sanjay','Radha','Vijay','Nisha','Ajay','Rekha','Prakash','Seema','Naveen','Asha','Sunil','Rima','Arun','Puja','Nitin','Swati','Kiran','Yashi','Bharat','Rina','Sachin','Shilpa','Tarun','Prerna','Vinod','Alka','Harish','Mona'];
const lastNames = ['Sharma','Verma','Patel','Gupta','Singh','Kumar','Yadav','Mishra','Joshi','Pandey','Tiwari','Chauhan','Mehta','Shah','Nair','Reddy','Rao','Iyer','Pillai','Menon','Dubey','Shukla','Tripathi','Saxena','Agarwal','Bansal','Goel','Jain','Bhatia','Kapoor'];

const randomName = () => `${firstNames[Math.floor(Math.random()*firstNames.length)]} ${lastNames[Math.floor(Math.random()*lastNames.length)]}`;
const randomEmail = (name, id) => `${name.toLowerCase().replace(/\s+/g,'.')}${id}@school.edu`;
const randomPhone = () => `+91 ${Math.floor(6000000000 + Math.random()*3999999999)}`;
const randomDate = (start, end) => new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await Promise.all([User.deleteMany({}), Student.deleteMany({}), Class.deleteMany({}), Attendance.deleteMany({})]);
    console.log('🗑️  Cleared existing data');

    // Create Admin
    const admin = await User.create({ name: 'Admin User', email: 'admin@attendify.com', password: 'Admin@123', role: 'admin', phone: '+91 9000000001', employeeId: 'ADM001' });
    console.log('👤 Admin created: admin@attendify.com / Admin@123');

    // Create Teachers
    const teacherData = [
      { name: 'Rajesh Sharma', email: 'rajesh@attendify.com' },
      { name: 'Priya Verma', email: 'priya@attendify.com' },
      { name: 'Sunil Patel', email: 'sunil@attendify.com' },
      { name: 'Meena Gupta', email: 'meena@attendify.com' },
      { name: 'Anil Kumar', email: 'anil@attendify.com' },
    ];
    const teachers = await User.insertMany(teacherData.map((t, i) => ({
      ...t, password: 'Teacher@123', role: 'teacher',
      phone: randomPhone(), employeeId: `TCH00${i+1}`
    })));
    console.log(`👨‍🏫 ${teachers.length} teachers created (password: Teacher@123)`);

    // Create Classes
    const classData = [
      { name: 'A', section: 'Morning', grade: 6, academicYear: '2024-25', subjects: ['Math','Science','English','Hindi','Social'] },
      { name: 'B', section: 'Morning', grade: 7, academicYear: '2024-25', subjects: ['Math','Science','English','Hindi','Social'] },
      { name: 'A', section: 'Afternoon', grade: 8, academicYear: '2024-25', subjects: ['Math','Science','English','Hindi','Social'] },
      { name: 'A', section: 'Morning', grade: 9, academicYear: '2024-25', subjects: ['Math','Physics','Chemistry','English','Hindi'] },
      { name: 'B', section: 'Afternoon', grade: 10, academicYear: '2024-25', subjects: ['Math','Physics','Chemistry','English','Hindi'] },
    ];
    const classes = await Class.insertMany(classData.map((c, i) => ({ ...c, teacherId: teachers[i]._id })));
    await Promise.all(teachers.map((t, i) => User.findByIdAndUpdate(t._id, { assignedClasses: [classes[i]._id] })));
    console.log(`🏫 ${classes.length} classes created`);

    // Create Parents and Students (100 students)
    const students = [];
    const parents = [];
    let studentCounter = 0;

    for (let ci = 0; ci < classes.length; ci++) {
      const cls = classes[ci];
      const numStudents = ci < 4 ? 20 : 20;

      for (let si = 0; si < numStudents; si++) {
        studentCounter++;
        const studentName = randomName();
        const studentId = `STU${String(studentCounter).padStart(4,'0')}`;
        const email = randomEmail(studentName, studentCounter);

        // Create parent
        const parentName = randomName();
        const parent = await User.create({
          name: parentName,
          email: `parent.${studentCounter}@gmail.com`,
          password: 'Parent@123',
          role: 'parent',
          phone: randomPhone()
        });
        parents.push(parent);

        // Create student user
        const studentUser = await User.create({
          name: studentName,
          email,
          password: 'Student@123',
          role: 'student',
          phone: randomPhone()
        });

        // Create student record
        const student = await Student.create({
          studentId,
          name: studentName,
          email,
          phone: randomPhone(),
          dateOfBirth: randomDate(new Date('2006-01-01'), new Date('2012-12-31')),
          gender: Math.random() > 0.5 ? 'Male' : 'Female',
          address: `Village ${Math.floor(Math.random()*50+1)}, District Block, Rural Area`,
          classId: cls._id,
          parentId: parent._id,
          userId: studentUser._id,
          enrollmentDate: randomDate(new Date('2024-04-01'), new Date('2024-06-30'))
        });
        students.push(student);

        // Update parent with child reference
        await User.findByIdAndUpdate(parent._id, { children: [student._id] });
      }
    }

    console.log(`🎓 ${students.length} students created`);

    // Generate attendance history for last 60 days
    const today = new Date();
    let attendanceCount = 0;

    for (let dayOffset = 60; dayOffset >= 0; dayOffset--) {
      const date = new Date(today);
      date.setDate(today.getDate() - dayOffset);
      date.setHours(0, 0, 0, 0);

      // Skip weekends
      if (date.getDay() === 0 || date.getDay() === 6) continue;

      for (const cls of classes) {
        const classStudents = students.filter(s => s.classId.toString() === cls._id.toString());
        if (classStudents.length === 0) continue;

        const records = classStudents.map(student => {
          // Randomize attendance with realistic patterns (75-95% for most students)
          const baseRate = 0.7 + Math.random() * 0.25;
          const rand = Math.random();
          let status;
          if (rand < baseRate) status = 'present';
          else if (rand < baseRate + 0.05) status = 'late';
          else status = 'absent';
          return { studentId: student._id, status, remarks: '' };
        });

        try {
          await Attendance.create({ classId: cls._id, teacherId: cls.teacherId, date, records });
          attendanceCount++;
        } catch (e) { /* skip duplicates */ }
      }
    }

    console.log(`📋 ${attendanceCount} attendance records created`);

    // Recalculate student summaries
    for (const student of students) {
      const allRecords = await Attendance.find({ classId: student.classId });
      let present = 0, absent = 0;
      for (const a of allRecords) {
        const r = a.records.find(r => r.studentId.toString() === student._id.toString());
        if (r) {
          if (r.status === 'present' || r.status === 'late') present++;
          else if (r.status === 'absent') absent++;
        }
      }
      student.attendanceSummary.presentDays = present;
      student.attendanceSummary.absentDays = absent;
      student.updateAttendanceSummary();
      await student.save();
    }

    console.log('📊 Student attendance summaries updated');
    console.log('\n🎉 Database seeding complete!');
    console.log('\n📝 Login Credentials:');
    console.log('   Admin:   admin@attendify.com / Admin@123');
    console.log('   Teacher: rajesh@attendify.com / Teacher@123');
    console.log('   Student: (any student email from DB) / Student@123');
    console.log('   Parent:  parent.1@gmail.com / Parent@123');

    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  }
}

seed();
