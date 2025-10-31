import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { TrendingUp, BarChart3, Users, Globe, Zap, ArrowRight, CheckCircle, Leaf, FileText, CloudRain, DollarSign, Lock, Smartphone, Github, Twitter, Linkedin, Mail, Sprout, Heart, Star } from 'lucide-react';

const HomePage = ({ onLoginClick, walletConnected, user, userRole }) => {
  const problems = [
    {
      icon: CloudRain,
      title: 'Crop Losses',
      description: 'Drought, floods, and extreme weather cause devastating crop losses worldwide'
    },
    {
      icon: DollarSign,
      title: 'High Costs',
      description: 'Traditional insurance is expensive and often inaccessible to small farmers'
    },
    {
      icon: Lock,
      title: 'Lack of Transparency',
      description: 'Complex paperwork and opaque processes make claims difficult'
    }
  ];

  const solutions = [
    {
      icon: Lock,
      title: 'Decentralized & Secure',
      description: 'Smart contracts on Hedera ensure trustless, transparent operations'
    },
    {
      icon: Zap,
      title: 'Automatic Payouts',
      description: 'Hedera-powered automatic payouts when weather triggers are met'
    },
    {
      icon: Users,
      title: 'Accessible to All',
      description: 'Low-cost insurance designed for farmers'
    }
  ];

  const howItWorks = [
    {
      step: '1',
      title: 'Buy Policy',
      description: 'Farmers select insurance policies tailored to their crops, region, and coverage'
    },
    {
      step: '2',
      title: 'IoT Monitoring',
      description: 'Weather APIs tracks rainfall, wind, and temperature in the insured region'
    },
    {
      step: '3',
      title: 'Auto Payout',
      description: 'Smart contracts execute automatic payouts to farmers when the predefined trigger conditions are met'
    }
  ];

  const features = [
    {
      icon: FileText,
      title: 'Transparent & Secure',
      description: 'All transactions and trigger events recorded on Hedera for full transparency'
    },
    {
      icon: Zap,
      title: 'Fast Payouts',
      description: 'Automatic payouts immediately after conditions are verified'
    },
    {
      icon: DollarSign,
      title: 'Minimal Fees',
      description: 'Low-cost insurance with no hidden fees or complex paperwork'
    },
    {
      icon: Smartphone,
      title: 'Easy Access',
      description: 'Mobile-friendly platform accessible from anywhere in the world'
    }
  ];

  const fadeInUp = {
    initial: { opacity: 0, y: 60 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6 }
  };

  const staggerContainer = {
    animate: {
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F9FAF9] to-white overflow-x-hidden">
      {/* Navigation */}
      <motion.nav
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-200 shadow-sm"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <motion.div
                className="flex items-center space-x-2"
              >
                <img src="/lg.png" alt="Verdant logo" className="w-8 h-8" />
                <h1 className="text-2xl font-bold"><span className="verdant-brand">Verdant</span></h1>
              </motion.div>
            </div>
            <div className="flex items-center">
              {user && localStorage.getItem('token') ? (
                <Link to={user.role === 'insurance_company' ? '/insurance-dashboard' : '/farmer-dashboard'}>
                  <motion.button
                    
                    whileTap={{ scale: 0.98 }}
                    className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white px-6 py-2 rounded-xl font-medium transition-all duration-200 shadow-lg hover:shadow-xl"
                  >
                    Go to App
                  </motion.button>
                </Link>
              ) : (
                <motion.button

                  whileTap={{ scale: 0.98 }}
                  onClick={onLoginClick}
                  className="connect-wallet-btn flex items-center justify-start"
                >
                  <img src="/icon-white-trans.png" alt="HashPack" className="w-5 h-5 mr-1" />
                  Connect Wallet
                </motion.button>
              )}
            </div>
          </div>
        </div>
      </motion.nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#F9FAF9] via-white to-[#F0F8F0] py-24 px-4 sm:px-6 lg:px-8">
        {/* Decorative Background Elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-[#66BB6A]/10 to-transparent rounded-full"></div>
          <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-gradient-to-tr from-[#2E7D32]/5 to-transparent rounded-full"></div>
          <div className="absolute top-20 left-20 w-4 h-4 bg-[#2E7D32]/20 rounded-full"></div>
          <div className="absolute top-40 right-32 w-6 h-6 bg-[#66BB6A]/15 rounded-full"></div>
          <div className="absolute bottom-32 left-1/4 w-3 h-3 bg-[#2E7D32]/25 rounded-full"></div>
        </div>

        <div className="relative max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center"
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="inline-flex items-center justify-center mb-8"
            >
              <img src="/lg.png" alt="Verdant logo" className="w-0 h-0" />
            </motion.div>

            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-gray-900 mb-8 leading-tight">
              <span className="block">Decentralized Crop Insurance</span>
              <span className="block bg-gradient-to-r from-[#2E7D32] to-[#66BB6A] bg-clip-text text-transparent">
                for a Resilient Future
              </span>
            </h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="text-xl md:text-2xl text-gray-600 mb-12 max-w-4xl mx-auto leading-relaxed"
            >
              Protecting farmers with blockchain-powered insurance, automated payouts, and complete transparency using Hedera technology
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.6 }}
              className="flex flex-col sm:flex-row gap-6 justify-center items-center"
            >
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={onLoginClick}
                className="bg-gradient-to-r from-[#2E7D32] to-[#66BB6A] hover:from-[#1B5E20] hover:to-[#4CAF50] text-white px-10 py-4 rounded-2xl font-semibold text-lg transition-all duration-300"
              >
                Get Started
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={onLoginClick}
                className="border border-gray-200/50 text-[#2E7D32] hover:bg-[#2E7D32]/10 hover:border-[#2E7D32]/30 px-10 py-4 rounded-2xl font-semibold text-lg transition-all duration-300 bg-white/90 backdrop-blur-sm"
              >
                For Insurers
              </motion.button>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="bg-gradient-to-b from-[#F9FAF9] to-white py-24 px-4 sm:px-6 lg:px-8 overflow-x-hidden">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-5xl font-bold text-gray-900 mb-6">
              The <span className="text-[#2E7D32]">Problem</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Understanding the challenges farmers face in traditional crop insurance
            </p>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-3 gap-8"
          >
            {problems.map((problem, index) => (
              <motion.div
                key={index}
                variants={fadeInUp}
                whileHover={{ y: -5 }}
                className="group relative bg-white rounded-2xl p-8 shadow-sm hover:shadow-lg transition-all duration-300 border border-gray-100"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-[#2E7D32]/5 to-[#66BB6A]/5 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative">
                  <motion.div
                    className="w-20 h-20 bg-[#66BB6A] rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg"
                  >
                    <problem.icon className="w-10 h-10 text-white" />
                  </motion.div>
                  <h3 className="text-xl font-bold text-gray-900 mb-4">{problem.title}</h3>
                  <p className="text-gray-600 leading-relaxed">{problem.description}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Solution Section */}
      <section className="bg-gradient-to-b from-white to-[#F9FAF9] py-24 px-4 sm:px-6 lg:px-8 overflow-x-hidden">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-5xl font-bold text-gray-900 mb-6">
              Our <span className="bg-gradient-to-r from-[#2E7D32] to-[#66BB6A] bg-clip-text text-transparent">Solution</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Innovative blockchain technology transforming crop insurance
            </p>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-3 gap-8"
          >
            {solutions.map((solution, index) => (
              <motion.div
                key={index}
                variants={fadeInUp}
                whileHover={{ y: -5 }}
                className="group relative bg-white rounded-2xl p-8 shadow-sm hover:shadow-lg transition-all duration-300 border border-gray-100"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-[#66BB6A]/5 to-[#2E7D32]/5 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative">
                  <motion.div
                    className="w-20 h-20 bg-[#66BB6A] rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg"
                  >
                    <solution.icon className="w-10 h-10 text-white" />
                  </motion.div>
                  <h3 className="text-xl font-bold text-gray-900 mb-4">{solution.title}</h3>
                  <p className="text-gray-600 leading-relaxed">{solution.description}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="bg-gradient-to-b from-[#F9FAF9] to-white py-24 px-4 sm:px-6 lg:px-8 overflow-x-hidden">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-5xl font-bold text-gray-900 mb-6">
              How It <span className="text-[#2E7D32]">Works</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Simple, transparent process from policy purchase to automated payout
            </p>
          </motion.div>

          {/* Desktop horizontal layout */}
          <div className="hidden md:block">
            <motion.div
              initial="initial"
              whileInView="animate"
              viewport={{ once: true }}
              variants={staggerContainer}
              className="flex items-center justify-center"
            >
              {howItWorks.map((step, index) => (
                <React.Fragment key={index}>
                  <motion.div
                    variants={fadeInUp}
                    className="flex flex-col items-center max-w-xs"
                  >
                    <motion.div
                      className="w-24 h-24 bg-[#66BB6A] rounded-2xl flex items-center justify-center mb-6 shadow-lg"
                    >
                      <span className="text-white font-bold text-2xl">{step.step}</span>
                    </motion.div>
                    <h3 className="text-xl font-bold text-gray-900 mb-4 text-center">{step.title}</h3>
                    <p className="text-gray-600 leading-relaxed text-center">{step.description}</p>
                  </motion.div>
                  {index < howItWorks.length - 1 && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.5, delay: 0.3 }}
                      viewport={{ once: true }}
                      className="mx-8"
                    >
                      <ArrowRight className="w-8 h-8 text-[#2E7D32]" />
                    </motion.div>
                  )}
                </React.Fragment>
              ))}
            </motion.div>
          </div>

          {/* Mobile vertical layout */}
          <motion.div
            variants={staggerContainer}
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            className="md:hidden space-y-8"
          >
            {howItWorks.map((step, index) => (
              <motion.div
                key={index}
                variants={fadeInUp}
                className="relative"
              >
                <div className="flex items-center">
                  <motion.div
                    className="w-16 h-16 bg-[#66BB6A] rounded-xl flex items-center justify-center mr-6 flex-shrink-0 shadow-lg"
                  >
                    <span className="text-white font-bold">{step.step}</span>
                  </motion.div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-2">{step.title}</h3>
                    <p className="text-gray-600 leading-relaxed">{step.description}</p>
                  </div>
                </div>
                {index < howItWorks.length - 1 && (
                  <div className="absolute left-8 top-16 w-0.5 h-8 bg-gradient-to-b from-[#2E7D32] to-transparent"></div>
                )}
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="bg-gradient-to-b from-white to-[#F9FAF9] py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-5xl font-bold text-gray-900 mb-6">
              Key <span className="bg-gradient-to-r from-[#2E7D32] to-[#66BB6A] bg-clip-text text-transparent">Features</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Advanced blockchain technology with a simple, user-friendly interface
            </p>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8"
          >
            {features.map((feature, index) => (
              <motion.div
                key={index}
                variants={fadeInUp}
                whileHover={{ y: -8 }}
                className="group relative bg-white rounded-2xl p-8 shadow-sm hover:shadow-xl transition-all duration-500 border border-gray-100 overflow-hidden"
              >
                {/* Background gradient overlay */}
                <div className={`absolute inset-0 bg-gradient-to-br ${
                  index === 0 ? 'from-[#2E7D32]/5 to-[#66BB6A]/5' :
                  index === 1 ? 'from-[#66BB6A]/5 to-[#2E7D32]/5' :
                  index === 2 ? 'from-[#2E7D32]/5 to-[#4CAF50]/5' :
                  'from-[#66BB6A]/5 to-[#4CAF50]/5'
                } rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500`}></div>

                <div className="relative">
                  {/* Icon in bright green circle at the top */}
                  <motion.div
                    whileHover={{ scale: 1.1, rotate: 5 }}
                    className="w-16 h-16 rounded-full flex items-center justify-center shadow-lg mb-6 mx-auto bg-[#66BB6A]"
                  >
                    <feature.icon className="w-8 h-8 text-white" />
                  </motion.div>

                  <h3 className="text-xl font-bold text-gray-900 mb-4 text-center">{feature.title}</h3>
                  <p className="text-gray-600 leading-relaxed text-center">{feature.description}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Call to Action Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#F9FAF9] via-white to-[#F0F8F0] py-24 px-4 sm:px-6 lg:px-8">
        {/* Decorative Background Elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
          <div className="absolute -top-20 -left-20 w-64 h-64 bg-[#66BB6A]/10 rounded-full"></div>
          <div className="absolute -bottom-32 -right-32 w-80 h-80 bg-[#2E7D32]/5 rounded-full"></div>
          <div className="absolute top-1/4 left-1/4 w-8 h-8 bg-[#66BB6A]/20 rounded-full"></div>
          <div className="absolute top-3/4 right-1/4 w-6 h-6 bg-[#2E7D32]/15 rounded-full"></div>
          <div className="absolute top-1/2 left-3/4 w-4 h-4 bg-[#66BB6A]/25 rounded-full"></div>
        </div>

        <div className="relative max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              whileInView={{ scale: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              viewport={{ once: true }}
              className="inline-flex items-center justify-center mb-8"
            >
              <img src="/lg.png" alt="Verdant logo" className="w-18 h-18 mb-6" />
            </motion.div>

            <h2 className="text-3xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-8 leading-tight">
              Ready to Get <span className="text-[#2E7D32]">Started?</span>
            </h2>

            <motion.p
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              viewport={{ once: true }}
              className="text-xl md:text-2xl text-gray-600 mb-12 leading-relaxed max-w-3xl mx-auto"
            >
              Experience secure, efficient, and transparent crop insurance with Verdant
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.6 }}
              viewport={{ once: true }}
              className="flex flex-col sm:flex-row gap-6 justify-center items-center"
            >
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={onLoginClick}
                className="bg-gradient-to-r from-[#2E7D32] to-[#66BB6A] hover:from-[#1B5E20] hover:to-[#4CAF50] text-white px-10 py-4 rounded-2xl font-bold text-lg transition-all duration-300"
              >
                Sign Up as Farmer
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={onLoginClick}
                className="border border-gray-200/50 text-[#2E7D32] hover:bg-[#2E7D32]/10 hover:border-[#2E7D32]/30 px-10 py-4 rounded-2xl font-bold text-lg transition-all duration-300 bg-white/90 backdrop-blur-sm"
              >
                Sign Up as Insurer
              </motion.button>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gradient-to-b from-gray-900 to-black text-white py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12"
          >
            <div className="col-span-1 md:col-span-2">
              <motion.div
                className="flex items-center space-x-2 mb-4"
              >
                <img src="/lgwhite.png" alt="Verdant logo" className="w-8 h-8" />
                <h3 className="text-2xl font-bold"><span className="verdant-brand-white">Verdant</span></h3>
                <img src="/Built_on_Hedera_White.png" alt="Built on Hedera" className="h-10 !ml-6" />
              </motion.div>
              <p className="text-gray-400 mb-6 leading-relaxed">
                Decentralized crop insurance platform on Hedera blockchain for a resilient farming future.
              </p>
              <div className="flex space-x-4">
                <motion.div whileHover={{ rotate: 5 }}>
                  <Twitter className="w-6 h-6 text-gray-400 hover:text-[#2E7D32] cursor-pointer transition-colors" />
                </motion.div>
                <motion.div whileHover={{ rotate: 5 }}>
                  <Linkedin className="w-6 h-6 text-gray-400 hover:text-[#2E7D32] cursor-pointer transition-colors" />
                </motion.div>
                <motion.div whileHover={{ rotate: 5 }}>
                  <Mail className="w-6 h-6 text-gray-400 hover:text-[#2E7D32] cursor-pointer transition-colors" />
                </motion.div>
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              viewport={{ once: true }}
            >
              <h4 className="font-bold mb-4 text-lg">Company</h4>
              <ul className="space-y-3 text-gray-400">
                <li><motion.a href="#" className="hover:text-[#2E7D32] transition-colors">About</motion.a></li>
                <li><motion.a href="#" className="hover:text-[#2E7D32] transition-colors">Contact</motion.a></li>
                <li><motion.a href="#" className="hover:text-[#2E7D32] transition-colors">Careers</motion.a></li>
              </ul>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              viewport={{ once: true }}
            >
              <h4 className="font-bold mb-4 text-lg">Legal</h4>
              <ul className="space-y-3 text-gray-400">
                <li><motion.a href="#" className="hover:text-[#2E7D32] transition-colors">Privacy</motion.a></li>
                <li><motion.a href="#" className="hover:text-[#2E7D32] transition-colors">Terms</motion.a></li>
                <li><motion.a href="#" className="hover:text-[#2E7D32] transition-colors">Security</motion.a></li>
              </ul>
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            viewport={{ once: true }}
            className="border-t border-gray-800 pt-8 text-center"
          >
            <div className="flex items-center justify-center space-x-2 mb-4">
              <span className="text-gray-400">&copy; 2025.</span>
              <span className="text-gray-400">All rights reserved.</span>
            </div>
            <div className="flex items-center justify-center space-x-1 text-sm text-gray-500">
              <span>Made with</span>
              <Heart className="w-4 h-4 text-red-500 fill-current" />
              <span>for farmers worldwide</span>
            </div>
          </motion.div>
        </div>
      </footer>

    </div>
  );
};

export default HomePage;
